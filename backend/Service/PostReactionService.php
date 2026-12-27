<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Like;
use App\Entity\Post;
use App\Entity\Repost;
use App\Entity\User;
use App\Event\PostLikedEvent;
use App\Event\PostRepostedEvent;
use App\Repository\BlockRepository;
use App\Repository\LikeRepository;
use App\Repository\RepostRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Contracts\EventDispatcher\EventDispatcherInterface;

/** Aimer et repartager un post. Chaque geste peut être rejoué sans effet : la réaction existe, ou non. */
class PostReactionService
{
    public function __construct(
        private readonly LikeRepository $likeRepository,
        private readonly RepostRepository $repostRepository,
        private readonly BlockRepository $blockRepository,
        private readonly EntityManagerInterface $em,
        private readonly EventDispatcherInterface $dispatcher,
    ) {
    }

    public function like(Post $post, User $user): void
    {
        $this->assertNoBlockWithAuthor($post, $user);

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

    public function repost(Post $post, User $user): void
    {
        $this->assertNoBlockWithAuthor($post, $user);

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
     * Un blocage, dans un sens ou dans l'autre, coupe les réactions qui notifient l'auteur : sans cela,
     * la personne bloquée pourrait continuer à le solliciter.
     */
    private function assertNoBlockWithAuthor(Post $post, User $user): void
    {
        $author = $post->getUser();

        if ($author->getId() !== $user->getId() && $this->blockRepository->isBlockedBetween($user, $author)) {
            throw new AccessDeniedHttpException('Action impossible : un blocage existe avec ce membre.');
        }
    }
}
