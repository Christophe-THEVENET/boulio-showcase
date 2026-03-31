<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Post;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\ORM\QueryBuilder;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Post>
 */
class PostRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Post::class);
    }

    /**
     * Returns a QueryBuilder for the chronological feed (visible posts only).
     *
     * @param int[] $excludeUserIds
     */
    public function getChronoFeedQuery(array $excludeUserIds = []): QueryBuilder
    {
        $qb = $this->createQueryBuilder('p')
            ->where('p.isHidden = false')
            ->orderBy('p.createdAt', 'DESC');

        if ($excludeUserIds !== []) {
            $qb->andWhere('p.user NOT IN (:excludeUserIds)')
               ->setParameter('excludeUserIds', $excludeUserIds);
        }

        return $qb;
    }

    /**
     * Returns trending post IDs using the score algorithm (native SQL for PostgreSQL):
     * score = (likes×2 + comments×3 + reposts×2) / (age_in_hours + 1)
     *
     * @param int[] $excludeUserIds
     * @return int[]
     */
    public function getTrendingPostIds(int $limit = 20, int $offset = 0, array $excludeUserIds = []): array
    {
        $conn = $this->getEntityManager()->getConnection();

        $excludeClause = '';
        if ($excludeUserIds !== []) {
            $placeholders = implode(',', array_fill(0, count($excludeUserIds), '?'));
            $excludeClause = "AND user_id NOT IN ({$placeholders})";
        }

        $sql = <<<SQL
            SELECT id FROM post
            WHERE is_hidden = false {$excludeClause}
            ORDER BY
                (likes_count * 2 + comments_count * 3 + reposts_count * 2)
                / (EXTRACT(EPOCH FROM NOW() - created_at) / 3600 + 1)
                DESC
            LIMIT ? OFFSET ?
        SQL;

        $params = array_merge(array_values($excludeUserIds), [$limit, $offset]);
        $result = $conn->executeQuery($sql, $params);

        return array_column($result->fetchAllAssociative(), 'id');
    }

    /**
     * Returns trending posts as entities, hydrated via Doctrine.
     *
     * @param int[] $excludeUserIds
     * @return Post[]
     */
    public function findTrending(int $limit = 20, int $offset = 0, array $excludeUserIds = []): array
    {
        $ids = $this->getTrendingPostIds($limit, $offset, $excludeUserIds);

        if ([] === $ids) {
            return [];
        }

        $posts = $this->createQueryBuilder('p')
            ->where('p.id IN (:ids)')
            ->setParameter('ids', $ids)
            ->getQuery()
            ->getResult();

        // Preserve trending order from native SQL
        $indexed = [];
        foreach ($posts as $post) {
            $indexed[$post->getId()] = $post;
        }

        $ordered = [];
        foreach ($ids as $id) {
            if (isset($indexed[$id])) {
                $ordered[] = $indexed[$id];
            }
        }

        return $ordered;
    }

    /**
     * Returns paginated posts from users followed by the given user.
     *
     * @param int[] $followingIds
     * @return array{0: Post[], 1: int}
     */
    public function findFollowingFeed(array $followingIds, int $limit = 20, int $offset = 0): array
    {
        if ([] === $followingIds) {
            return [[], 0];
        }

        $qb = $this->createQueryBuilder('p')
            ->where('p.isHidden = false')
            ->andWhere('p.user IN (:ids)')
            ->setParameter('ids', $followingIds)
            ->orderBy('p.createdAt', 'DESC');

        $total = (int) (clone $qb)
            ->select('COUNT(p.id)')
            ->resetDQLPart('orderBy')
            ->getQuery()
            ->getSingleScalarResult();

        $posts = $qb
            ->setFirstResult($offset)
            ->setMaxResults($limit)
            ->getQuery()
            ->getResult();

        return [$posts, $total];
    }

    /**
     * Returns posts by a specific user, ordered by date.
     *
     * @return Post[]
     */
    public function findByUser(int $userId): array
    {
        return $this->createQueryBuilder('p')
            ->where('p.user = :userId')
            ->andWhere('p.isHidden = false')
            ->setParameter('userId', $userId)
            ->orderBy('p.createdAt', 'DESC')
            ->getQuery()
            ->getResult();
    }

    /**
     * Returns paginated posts by a specific user.
     *
     * @return array{0: Post[], 1: int}
     */
    public function findByUserPaginated(int $userId, int $limit = 20, int $offset = 0): array
    {
        $qb = $this->createQueryBuilder('p')
            ->where('p.user = :userId')
            ->andWhere('p.isHidden = false')
            ->setParameter('userId', $userId)
            ->orderBy('p.createdAt', 'DESC');

        $total = (int) (clone $qb)
            ->select('COUNT(p.id)')
            ->resetDQLPart('orderBy')
            ->getQuery()
            ->getSingleScalarResult();

        $posts = $qb
            ->setFirstResult($offset)
            ->setMaxResults($limit)
            ->getQuery()
            ->getResult();

        return [$posts, $total];
    }

    /**
     * Returns paginated posts AND reposts by a specific user, merged chronologically.
     *
     * Each row is an array with:
     *   - 'post'       Post entity
     *   - 'reposterId' int|null  — non-null when the entry is a repost
     *   - 'repostedAt' string    — ISO date used for sorting (post.createdAt for originals, repost.createdAt for reposts)
     *
     * @return array{0: array<array{post: Post, reposterId: int|null, repostedAt: string}>, 1: int}
     */
    public function findByUserWithRepostsPaginated(int $userId, int $limit = 20, int $offset = 0): array
    {
        $em   = $this->getEntityManager();
        $conn = $em->getConnection();

        // UNION of original posts + reposts — both sorted by the relevant date
        $sql = "
            SELECT p.id AS post_id, p.created_at AS sort_date, NULL::int AS reposter_id
            FROM post p
            WHERE p.user_id = :userId AND p.is_hidden = false

            UNION ALL

            SELECT p.id AS post_id, r.created_at AS sort_date, r.user_id AS reposter_id
            FROM repost r
            JOIN post p ON r.post_id = p.id
            WHERE r.user_id = :userId AND p.is_hidden = false

            ORDER BY sort_date DESC
            LIMIT :limit OFFSET :offset
        ";

        $countSql = "
            SELECT COUNT(*) FROM (
                SELECT p.id
                FROM post p
                WHERE p.user_id = :userId AND p.is_hidden = false

                UNION ALL

                SELECT p.id
                FROM repost r
                JOIN post p ON r.post_id = p.id
                WHERE r.user_id = :userId AND p.is_hidden = false
            ) AS combined
        ";

        $rows  = $conn->fetchAllAssociative($sql, ['userId' => $userId, 'limit' => $limit, 'offset' => $offset]);
        $total = (int) $conn->fetchOne($countSql, ['userId' => $userId]);

        if (empty($rows)) {
            return [[], $total];
        }

        // Batch-load Post entities
        $postIds = array_unique(array_column($rows, 'post_id'));
        $posts   = $this->createQueryBuilder('p')
            ->where('p.id IN (:ids)')
            ->setParameter('ids', $postIds)
            ->getQuery()
            ->getResult();

        $postMap = [];
        foreach ($posts as $post) {
            $postMap[$post->getId()] = $post;
        }

        $result = [];
        foreach ($rows as $row) {
            $postId = (int) $row['post_id'];
            if (!isset($postMap[$postId])) {
                continue;
            }
            $result[] = [
                'post'       => $postMap[$postId],
                'reposterId' => $row['reposter_id'] !== null ? (int) $row['reposter_id'] : null,
                'repostedAt' => $row['sort_date'],
            ];
        }

        return [$result, $total];
    }
}
