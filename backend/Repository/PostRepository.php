<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Post;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\DBAL\ArrayParameterType;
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
     * Le fil, du plus récent au plus ancien.
     *
     * @param int[] $excludedUserIds
     *
     * @return array{0: Post[], 1: int} la page, et le total
     */
    public function findChronoFeed(array $excludedUserIds, int $limit, int $offset): array
    {
        $qb = $this->visiblePosts();

        if ($excludedUserIds !== []) {
            $qb->andWhere('p.user NOT IN (:excludedUserIds)')
               ->setParameter('excludedUserIds', $excludedUserIds);
        }

        return $this->paginate($qb, $limit, $offset);
    }

    /**
     * Le fil des tendances, dans l'ordre de son score.
     *
     * score = (j'aime × 2 + commentaires × 3 + repartages × 2) / (âge en heures + 1)
     *
     * En SQL natif : DQL ne connaît pas EXTRACT(EPOCH …). Tout ce qui varie passe en paramètre.
     *
     * @param int[] $excludedUserIds
     *
     * @return array{0: Post[], 1: int} la page, et le total
     */
    public function findTrending(array $excludedUserIds, int $limit, int $offset): array
    {
        // NOT IN () n'est pas du SQL valide ; 0 n'est l'identifiant de personne
        $excluded = $excludedUserIds !== [] ? $excludedUserIds : [0];
        $conn = $this->getEntityManager()->getConnection();

        $ids = $conn->fetchFirstColumn(
            <<<'SQL'
                SELECT id FROM post
                WHERE is_hidden = false AND user_id NOT IN (:excluded)
                ORDER BY
                    (likes_count * 2 + comments_count * 3 + reposts_count * 2)
                    / (EXTRACT(EPOCH FROM NOW() - created_at) / 3600 + 1) DESC,
                    created_at DESC
                LIMIT :limit OFFSET :offset
                SQL,
            ['excluded' => $excluded, 'limit' => $limit, 'offset' => $offset],
            ['excluded' => ArrayParameterType::INTEGER],
        );
        $total = (int) $conn->fetchOne(
            'SELECT COUNT(*) FROM post WHERE is_hidden = false AND user_id NOT IN (:excluded)',
            ['excluded' => $excluded],
            ['excluded' => ArrayParameterType::INTEGER],
        );

        // Rendus dans l'ordre du score, que la seconde lecture ne connaît pas
        $posts = $this->findIndexedById($ids);

        return [array_values(array_filter(array_map(static fn (int $id): ?Post => $posts[$id] ?? null, $ids))), $total];
    }

    /**
     * Les posts de ces membres, du plus récent au plus ancien.
     *
     * @param int[] $authorIds
     *
     * @return array{0: Post[], 1: int} la page, et le total
     */
    public function findByAuthors(array $authorIds, int $limit, int $offset): array
    {
        if ($authorIds === []) {
            return [[], 0];
        }

        $qb = $this->visiblePosts()
            ->andWhere('p.user IN (:authorIds)')
            ->setParameter('authorIds', $authorIds);

        return $this->paginate($qb, $limit, $offset);
    }

    /**
     * Les posts d'un membre et ceux qu'il a repartagés, mêlés par date.
     *
     * `repostedAt` est la date de tri : celle du repartage, ou celle du post s'il est de lui.
     * `reposterId` est null pour un post de lui.
     *
     * @return array{0: array<array{post: Post, reposterId: int|null, repostedAt: string}>, 1: int} la page, et le total
     */
    public function findTimeline(int $userId, int $limit, int $offset): array
    {
        $conn = $this->getEntityManager()->getConnection();

        $rows = $conn->fetchAllAssociative(
            <<<'SQL'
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
                SQL,
            ['userId' => $userId, 'limit' => $limit, 'offset' => $offset],
        );
        $total = (int) $conn->fetchOne(
            <<<'SQL'
                SELECT
                    (SELECT COUNT(*) FROM post p WHERE p.user_id = :userId AND p.is_hidden = false)
                    + (SELECT COUNT(*) FROM repost r JOIN post p ON r.post_id = p.id
                       WHERE r.user_id = :userId AND p.is_hidden = false)
                SQL,
            ['userId' => $userId],
        );

        $posts = $this->findIndexedById(array_unique(array_column($rows, 'post_id')));

        $timeline = [];
        foreach ($rows as $row) {
            if (isset($posts[$row['post_id']])) {
                $timeline[] = [
                    'post' => $posts[$row['post_id']],
                    'reposterId' => $row['reposter_id'],
                    'repostedAt' => $row['sort_date'],
                ];
            }
        }

        return [$timeline, $total];
    }

    /**
     * Charge les médias de tous ces posts en une requête : Doctrine remplit les collections des
     * entités déjà connues. Joints au fil lui-même, ils fausseraient sa limite (une ligne par média).
     *
     * @param Post[] $posts
     */
    public function preloadMedias(array $posts): void
    {
        $this->createQueryBuilder('p')
            ->addSelect('m')
            ->leftJoin('p.medias', 'm')
            ->where('p IN (:posts)')
            ->setParameter('posts', $posts)
            ->getQuery()
            ->getResult();
    }

    /** Les posts visibles et leur auteur, chargé avec eux : sinon, une requête de plus par post. */
    private function visiblePosts(): QueryBuilder
    {
        return $this->createQueryBuilder('p')
            ->addSelect('u')
            ->join('p.user', 'u')
            ->where('p.isHidden = false')
            ->orderBy('p.createdAt', 'DESC');
    }

    /**
     * @param int[] $ids
     *
     * @return array<int, Post> rangés par identifiant
     */
    private function findIndexedById(array $ids): array
    {
        if ($ids === []) {
            return [];
        }

        return $this->createQueryBuilder('p', 'p.id')
            ->addSelect('u')
            ->join('p.user', 'u')
            ->where('p.id IN (:ids)')
            ->setParameter('ids', $ids)
            ->getQuery()
            ->getResult();
    }

    /**
     * @return array{0: Post[], 1: int} la page, et le total
     */
    private function paginate(QueryBuilder $qb, int $limit, int $offset): array
    {
        $total = (int) (clone $qb)
            ->select('COUNT(p.id)')
            ->resetDQLPart('orderBy')
            ->getQuery()
            ->getSingleScalarResult();

        return [$qb->setFirstResult($offset)->setMaxResults($limit)->getQuery()->getResult(), $total];
    }
}
