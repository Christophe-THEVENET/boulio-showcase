<?php

declare(strict_types=1);

namespace App\Service;

use App\DTO\Post\CreatePostRequest;
use App\DTO\Post\PostResponse;
use App\DTO\Post\UpdatePostRequest;
use App\Entity\Like;
use App\Entity\Post;
use App\Entity\Repost;
use App\Entity\User;
use App\Event\PostLikedEvent;
use App\Event\PostRepostedEvent;
use App\Repository\BlockRepository;
use App\Repository\FollowRepository;
use App\Repository\LikeRepository;
use App\Repository\PostRepository;
use App\Repository\RepostRepository;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Log\LoggerInterface;
use Symfony\Component\EventDispatcher\EventDispatcherInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Mercure\HubInterface;
use Symfony\Component\Mercure\Update;

class PostService
{
    public function __construct(
        private readonly PostRepository $postRepository,
        private readonly LikeRepository $likeRepository,
        private readonly RepostRepository $repostRepository,
        private readonly FollowRepository $followRepository,
        private readonly BlockRepository $blockRepository,
        private readonly EntityManagerInterface $em,
        private readonly EventDispatcherInterface $dispatcher,
        private readonly HubInterface $hub,
        private readonly LoggerInterface $logger,
    ) {
    }

    /**
     * Returns a paginated feed as PostResponse[].
     *
     * @return array{data: PostResponse[], page: int, totalPages: int, total: int}
     */
    public function getFeed(string $sort, int $page, ?User $viewer): array
    {
        $limit = 20;
        $offset = ($page - 1) * $limit;

        $excludeIds = $viewer !== null
            ? $this->blockRepository->findAllBlockedIdsBetween($viewer)
            : [];

        if ($sort === 'trending') {
            $posts = $this->postRepository->findTrending($limit, $offset, $excludeIds);
            $total = $this->postRepository->count(['isHidden' => false]);
        } else {
            $total = $this->postRepository->count(['isHidden' => false]);

            $posts = $this->postRepository->getChronoFeedQuery($excludeIds)
                ->setFirstResult($offset)
                ->setMaxResults($limit)
                ->getQuery()
                ->getResult();
        }

        $data = $this->toResponses($posts, $viewer);

        return [
            'data' => $data,
            'page' => $page,
            'totalPages' => (int) ceil($total / $limit),
            'total' => $total,
        ];
    }

    /**
     * Returns a Post entity by ID or throws 404.
     */
    public function getById(int $id): Post
    {
        $post = $this->postRepository->find($id);

        if ($post === null || $post->isHidden()) {
            throw new NotFoundHttpException('Post introuvable.');
        }

        return $post;
    }

    /**
     * Creates a new post.
     */
    public function create(User $author, CreatePostRequest $dto): Post
    {
        $post = new Post();
        $post->setUser($author);
        $post->setContent($dto->content);
        $post->setVideoUrl($dto->videoUrl);

        $this->em->persist($post);
        $this->em->flush();

        $this->publishNewPostEvent($post);

        return $post;
    }

    /**
     * Publishes a Mercure event on topic "feed/new-post" so connected clients
     * can display a "new posts available" banner.
     */
    private function publishNewPostEvent(Post $post): void
    {
        try {
            $this->hub->publish(new Update(
                'feed/new-post',
                (string) json_encode([
                    'postId' => $post->getId(),
                    'authorId' => $post->getUser()->getId(),
                    'authorDisplayName' => $post->getUser()->getDisplayName(),
                ], JSON_THROW_ON_ERROR),
                false,
            ));
        } catch (\Throwable $e) {
            $this->logger->error('Failed to publish new post Mercure event', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Updates post content.
     */
    public function update(Post $post, UpdatePostRequest $dto): Post
    {
        $post->setContent($dto->content);
        $post->setVideoUrl($dto->videoUrl);
        $post->setIsEdited(true);

        $this->em->flush();

        return $post;
    }

    /**
     * Deletes a post.
     */
    public function delete(Post $post): void
    {
        $this->em->remove($post);
        $this->em->flush();
    }

    /**
     * Likes a post (idempotent).
     */
    public function like(Post $post, User $user): void
    {
        if ($this->likeRepository->existsByUserAndPost($user->getId(), $post->getId())) {
            return;
        }

        $like = new Like();
        $like->setUser($user);
        $like->setPost($post);

        $post->incrementLikesCount();

        $this->em->persist($like);
        $this->em->flush();

        $this->dispatcher->dispatch(new PostLikedEvent($post, $user));
    }

    /**
     * Unlikes a post (idempotent).
     */
    public function unlike(Post $post, User $user): void
    {
        $like = $this->likeRepository->findByUserAndPost($user->getId(), $post->getId());

        if ($like === null) {
            return;
        }

        $post->decrementLikesCount();

        $this->em->remove($like);
        $this->em->flush();
    }

    /**
     * Reposts a post (idempotent).
     */
    public function repost(Post $post, User $user): void
    {
        if ($this->repostRepository->existsByUserAndPost($user->getId(), $post->getId())) {
            return;
        }

        $repost = new Repost();
        $repost->setUser($user);
        $repost->setPost($post);

        $post->incrementRepostsCount();

        $this->em->persist($repost);
        $this->em->flush();

        $this->dispatcher->dispatch(new PostRepostedEvent($post, $user));
    }

    /**
     * Removes a repost (idempotent).
     */
    public function unrepost(Post $post, User $user): void
    {
        $repost = $this->repostRepository->findByUserAndPost($user->getId(), $post->getId());

        if ($repost === null) {
            return;
        }

        $post->decrementRepostsCount();

        $this->em->remove($repost);
        $this->em->flush();
    }

    /**
     * Exposes the PostRepository for use in other services/controllers.
     */
    public function getPostRepository(): PostRepository
    {
        return $this->postRepository;
    }

    /**
     * Converts multiple Post entities to PostResponse DTOs with batched queries.
     *
     * @param Post[] $posts
     * @return PostResponse[]
     */
    public function toResponses(array $posts, ?User $viewer, ?User $reposter = null): array
    {
        if (empty($posts)) {
            return [];
        }

        $postIds   = array_map(fn (Post $p) => $p->getId(), $posts);
        $authorIds = array_values(array_unique(array_map(fn (Post $p) => $p->getUser()->getId(), $posts)));

        $likedSet    = [];
        $repostedSet = [];
        $followedSet = [];
        $blockedSet  = [];

        if ($viewer !== null) {
            $likedIds    = $this->likeRepository->findLikedPostIdsByUser($viewer->getId(), $postIds);
            $repostedIds = $this->repostRepository->findRepostedPostIdsByUser($viewer->getId(), $postIds);
            $followedIds = $this->followRepository->findFollowedAmong($viewer, $authorIds);
            $blockedIds  = $this->blockRepository->findBlockedAmong($viewer, $authorIds);

            $likedSet    = array_flip($likedIds);
            $repostedSet = array_flip($repostedIds);
            $followedSet = array_flip($followedIds);
            $blockedSet  = array_flip($blockedIds);
        }

        return array_map(function (Post $post) use ($viewer, $reposter, $likedSet, $repostedSet, $followedSet, $blockedSet): PostResponse {
            $authorId = $post->getUser()->getId();

            return PostResponse::fromEntity(
                $post,
                $viewer,
                isset($followedSet[$authorId]),
                isset($blockedSet[$authorId]),
                $reposter,
                isset($likedSet[$post->getId()]),
                isset($repostedSet[$post->getId()]),
            );
        }, $posts);
    }

    /**
     * Converts a Post entity to a PostResponse DTO.
     */
    public function toResponse(Post $post, ?User $viewer, ?User $reposter = null): PostResponse
    {
        $isAuthorFollowedByMe = false;
        $isAuthorBlockedByMe  = false;
        $isLiked = false;
        $isReposted = false;

        if ($viewer !== null) {
            $isAuthorFollowedByMe = $this->followRepository->isFollowing($viewer, $post->getUser());
            $isAuthorBlockedByMe  = $this->blockRepository->isBlocking($viewer, $post->getUser());
            $isLiked = $this->likeRepository->existsByUserAndPost($viewer->getId(), $post->getId());
            $isReposted = $this->repostRepository->existsByUserAndPost($viewer->getId(), $post->getId());
        }

        return PostResponse::fromEntity($post, $viewer, $isAuthorFollowedByMe, $isAuthorBlockedByMe, $reposter, $isLiked, $isReposted);
    }
}
