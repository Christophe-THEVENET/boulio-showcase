<?php

declare(strict_types=1);

namespace App\DTO\Post;

use App\Entity\Post;
use App\Entity\User;

final readonly class PostResponse
{
    /**
     * @param array<string, mixed>        $user
     * @param array<array<string, mixed>> $medias
     * @param array<string, mixed>|null   $repostedBy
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
        public ?array $repostedBy = null,
    ) {
    }

    public static function fromEntity(
        Post $post,
        ?User $viewer,
        bool $isAuthorFollowedByMe = false,
        bool $isAuthorBlockedByMe = false,
        ?User $reposter = null,
        bool $isLiked = false,
        bool $isReposted = false,
    ): self
    {
        $author = $post->getUser();

        $medias = [];
        foreach ($post->getMedias() as $media) {
            $medias[] = [
                'id'           => $media->getId(),
                'filename'     => $media->getFilename(),
                'originalName' => $media->getOriginalName(),
                'type'         => $media->getType(),
                'mimeType'     => $media->getMimeType(),
                'size'         => $media->getSize(),
                'url'          => '/storage/' . $media->getFilename(),
                'position'     => $media->getPosition(),
            ];
        }

        $repostedByData = null;
        if ($reposter !== null) {
            $repostedByData = [
                'id'          => $reposter->getId(),
                'pseudo'      => $reposter->getPseudo(),
                'displayName' => $reposter->getDisplayName(),
                'avatar'      => $reposter->getAvatarUrl(),
            ];
        }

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
                'isBlockedByMe'  => $isAuthorBlockedByMe,
            ],
            medias: $medias,
            videoUrl: $post->getVideoUrl(),
            repostedBy: $repostedByData,
        );
    }
}
