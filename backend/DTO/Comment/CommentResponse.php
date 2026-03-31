<?php

declare(strict_types=1);

namespace App\DTO\Comment;

use App\Entity\Comment;

final readonly class CommentResponse
{
    /**
     * @param array<string, mixed>   $user
     * @param CommentResponse[]      $replies
     */
    public function __construct(
        public int $id,
        public string $content,
        public string $createdAt,
        public array $user,
        public array $replies,
    ) {
    }

    public static function fromEntity(Comment $comment): self
    {
        $author = $comment->getUser();

        $replies = [];
        foreach ($comment->getReplies() as $reply) {
            if (!$reply->isHidden()) {
                $replies[] = self::fromEntity($reply);
            }
        }

        return new self(
            id: $comment->getId(),
            content: $comment->getContent(),
            createdAt: $comment->getCreatedAt()->format('c'),
            user: [
                'id' => $author->getId(),
                'pseudo' => $author->getPseudo(),
                'displayName' => $author->getDisplayName(),
                'avatar' => $author->getAvatarUrl(),
            ],
            replies: $replies,
        );
    }
}
