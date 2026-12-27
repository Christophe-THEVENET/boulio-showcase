<?php

declare(strict_types=1);

namespace App\DTO\Comment;

use App\DTO\User\UserSummaryResponse;
use App\Entity\Comment;

final readonly class CommentResponse
{
    /**
     * @param CommentResponse[] $replies
     */
    public function __construct(
        public int $id,
        public string $content,
        public string $createdAt,
        public UserSummaryResponse $user,
        public array $replies,
    ) {
    }

    public static function fromEntity(Comment $comment): self
    {
        $replies = [];
        // Une réponse n'en reçoit pas d'autre : lire sa liste coûterait une requête pour rien
        if (!$comment->isReply()) {
            foreach ($comment->getReplies() as $reply) {
                if (!$reply->isHidden()) {
                    $replies[] = self::fromEntity($reply);
                }
            }
        }

        return new self(
            id: $comment->getId(),
            content: $comment->getContent(),
            createdAt: $comment->getCreatedAt()->format('c'),
            user: UserSummaryResponse::fromEntity($comment->getUser()),
            replies: $replies,
        );
    }
}
