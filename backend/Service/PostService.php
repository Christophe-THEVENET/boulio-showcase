<?php

declare(strict_types=1);

namespace App\Service;

use App\DTO\Post\PostRequest;
use App\Entity\Post;
use App\Entity\User;
use App\Event\PostCreatedEvent;
use App\Repository\PostRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Contracts\EventDispatcher\EventDispatcherInterface;

/** La vie d'un post : le trouver, l'écrire, le corriger, le supprimer. */
class PostService
{
    public function __construct(
        private readonly PostRepository $postRepository,
        private readonly PostMediaService $postMediaService,
        private readonly ModerationService $moderationService,
        private readonly EntityManagerInterface $em,
        private readonly EventDispatcherInterface $dispatcher,
    ) {
    }

    /**
     * @throws NotFoundHttpException si le post n'existe pas, ou si la modération l'a masqué
     */
    public function getById(int $id): Post
    {
        $post = $this->postRepository->find($id);

        if ($post === null || $post->isHidden()) {
            throw new NotFoundHttpException('Publication introuvable.');
        }

        return $post;
    }

    public function create(User $author, PostRequest $request): Post
    {
        $this->moderationService->assertAllowed($request->content);

        $post = new Post();
        $post->setUser($author);
        $post->setContent($request->content);
        $post->setVideoUrl($request->videoUrl);

        $this->em->persist($post);
        $this->em->flush();

        $this->dispatcher->dispatch(new PostCreatedEvent($post));

        return $post;
    }

    public function update(Post $post, PostRequest $request): void
    {
        $this->moderationService->assertAllowed($request->content);

        $post->setContent($request->content);
        $post->setVideoUrl($request->videoUrl);
        $post->setIsEdited(true);

        $this->em->flush();
    }

    /** Supprime un post, puis ses fichiers : une fois la ligne partie, plus rien ne dit où ils sont. */
    public function delete(Post $post): void
    {
        $filenames = $this->postMediaService->filenamesOf($post);

        $this->em->remove($post);
        $this->em->flush();

        $this->postMediaService->deleteFiles($filenames);
    }
}
