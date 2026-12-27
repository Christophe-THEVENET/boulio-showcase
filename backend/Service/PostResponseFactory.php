<?php

declare(strict_types=1);

namespace App\Service;

use App\DTO\Post\PostResponse;
use App\Entity\Post;
use App\Entity\User;
use App\Repository\BlockRepository;
use App\Repository\FollowRepository;
use App\Repository\LikeRepository;
use App\Repository\PostRepository;
use App\Repository\RepostRepository;

/** Prépare des posts pour l'API, vus par un lecteur : ce qu'il a aimé, repartagé, qui il suit ou bloque. */
final readonly class PostResponseFactory
{
    public function __construct(
        private PostRepository $postRepository,
        private LikeRepository $likeRepository,
        private RepostRepository $repostRepository,
        private FollowRepository $followRepository,
        private BlockRepository $blockRepository,
    ) {
    }

    public function create(Post $post, ?User $viewer): PostResponse
    {
        return $this->createAll([$post], $viewer)[0];
    }

    /**
     * Tout ce qui dépend du lecteur se lit en une requête par sujet pour la liste entière, jamais post
     * par post.
     *
     * @param Post[] $posts
     *
     * @return PostResponse[]
     */
    public function createAll(array $posts, ?User $viewer, ?User $reposter = null): array
    {
        if ($posts === []) {
            return [];
        }

        $this->postRepository->preloadMedias($posts);

        $liked = $reposted = $followed = $blocked = [];

        if ($viewer !== null) {
            $postIds = array_map(static fn (Post $post): int => $post->getId(), $posts);
            $authorIds = array_values(array_unique(array_map(static fn (Post $post): int => $post->getUser()->getId(), $posts)));

            $liked = array_flip($this->likeRepository->findLikedPostIdsByUser($viewer->getId(), $postIds));
            $reposted = array_flip($this->repostRepository->findRepostedPostIdsByUser($viewer->getId(), $postIds));
            $followed = array_flip($this->followRepository->findFollowedAmong($viewer, $authorIds));
            $blocked = array_flip($this->blockRepository->findBlockedAmong($viewer, $authorIds));
        }

        return array_map(static fn (Post $post): PostResponse => PostResponse::fromEntity(
            $post,
            isAuthorFollowedByMe: isset($followed[$post->getUser()->getId()]),
            isAuthorBlockedByMe: isset($blocked[$post->getUser()->getId()]),
            reposter: $reposter,
            isLiked: isset($liked[$post->getId()]),
            isReposted: isset($reposted[$post->getId()]),
        ), $posts);
    }
}
