<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Comment;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Comment>
 */
class CommentRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Comment::class);
    }

    /**
     * Les commentaires d'un post, avec leurs réponses et tous leurs auteurs, en une seule requête.
     *
     * @return Comment[]
     */
    public function findByPostWithReplies(int $postId): array
    {
        return $this->createQueryBuilder('c')
            ->addSelect('author', 'reply', 'replyAuthor')
            ->join('c.user', 'author')
            ->leftJoin('c.replies', 'reply')
            ->leftJoin('reply.user', 'replyAuthor')
            ->where('c.post = :postId')
            ->andWhere('c.parent IS NULL')
            ->andWhere('c.isHidden = false')
            ->setParameter('postId', $postId)
            ->orderBy('c.createdAt', 'ASC')
            ->getQuery()
            ->getResult();
    }
}
