<?php

declare(strict_types=1);

namespace App\DTO\Post;

use App\DTO\User\UserSummaryResponse;
use App\Entity\Post;
use App\Entity\User;

final readonly class PostResponse
{
    /**
     * @param array<string, mixed> $user
     * @param PostMediaResponse[]  $medias
     */
    public function __construct(
        public int $id,
        public string $content,
        public int $likesCount,
        public int $commentsCount,
        public int $repostsCount,
        public bool $isEdited,
        public bool $isLiked,
        public bool $isReposted,
        public string $createdAt,
        public array $user,
        public array $medias,
        public ?string $videoUrl,
        public ?UserSummaryResponse $repostedBy = null,
    ) {
    }

    public static function fromEntity(
        Post $post,
        bool $isAuthorFollowedByMe = false,
        bool $isAuthorBlockedByMe = false,
        ?User $reposter = null,
        bool $isLiked = false,
        bool $isReposted = false,
    ): self {
        $author = $post->getUser();

        return new self(
            id: $post->getId(),
            content: $post->getContent(),
            likesCount: $post->getLikesCount(),
            commentsCount: $post->getCommentsCount(),
            repostsCount: $post->getRepostsCount(),
            isEdited: $post->isEdited(),
            isLiked: $isLiked,
            isReposted: $isReposted,
            createdAt: $post->getCreatedAt()->format('c'),
            user: [
                'id' => $author->getId(),
                'pseudo' => $author->getPseudo(),
                'displayName' => $author->getDisplayName(),
                'avatar' => $author->getAvatarUrl(),
                'isFollowedByMe' => $isAuthorFollowedByMe,
                'isBlockedByMe' => $isAuthorBlockedByMe,
            ],
            medias: array_values(array_map(PostMediaResponse::fromEntity(...), $post->getMedias()->toArray())),
            videoUrl: $post->getVideoUrl(),
            repostedBy: $reposter !== null ? UserSummaryResponse::fromEntity($reposter) : null,
        );
    }
}
