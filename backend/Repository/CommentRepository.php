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
     * Returns top-level comments for a post (no parent), with their replies eager loaded.
     *
     * @return Comment[]
     */
    public function findByPostWithReplies(int $postId): array
    {
        return $this->createQueryBuilder('c')
            ->leftJoin('c.replies', 'r')
            ->addSelect('r')
            ->where('c.post = :postId')
            ->andWhere('c.parent IS NULL')
            ->andWhere('c.isHidden = false')
            ->setParameter('postId', $postId)
            ->orderBy('c.createdAt', 'ASC')
            ->getQuery()
            ->getResult();
    }
}
