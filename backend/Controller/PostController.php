<?php

declare(strict_types=1);

namespace App\Controller\Api\V1;

use App\Controller\Trait\ApiResponseTrait;
use App\DTO\Comment\CreateCommentRequest;
use App\DTO\Post\CreatePostRequest;
use App\DTO\Post\UpdatePostRequest;
use App\Entity\User;
use App\Repository\PostMediaRepository;
use App\Security\PostVoter;
use App\Service\CommentService;
use App\Service\PostMediaService;
use App\Service\PostService;
use App\Service\UserService;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\RateLimiter\RateLimiterFactory;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Validator\Validator\ValidatorInterface;

#[Route('/api/v1/posts')]
class PostController extends AbstractController
{
    use ApiResponseTrait;

    public function __construct(
        private readonly PostService $postService,
        private readonly PostMediaService $postMediaService,
        private readonly PostMediaRepository $postMediaRepository,
        private readonly CommentService $commentService,
        private readonly ValidatorInterface $validator,
        private readonly UserService $userService,
    ) {
    }

    /** GET /api/v1/posts — Feed public */
    #[Route('', methods: ['GET'])]
    public function feed(Request $request): JsonResponse
    {
        $sort = $request->query->get('sort', 'chrono');
        $page = max(1, (int) $request->query->get('page', '1'));

        /** @var User|null $viewer */
        $viewer = $this->getUser();

        if ($sort === 'following') {
            if (!$viewer instanceof User) {
                return $this->error('Authentification requise.', Response::HTTP_UNAUTHORIZED);
            }
            $result = $this->userService->getFollowingFeed($viewer, $page);
            $items = $this->postService->toResponses($result['data'], $viewer);

            return $this->paginated($items, $page, $result['perPage'], $result['total']);
        }

        if (!in_array($sort, ['chrono', 'trending'], true)) {
            $sort = 'chrono';
        }

        $result = $this->postService->getFeed($sort, $page, $viewer);

        $response = $this->paginated($result['data'], $page, 20, $result['total']);
        if ($viewer === null) {
            $response->setPublic();
            $response->setMaxAge(30);
        }

        return $response;
    }

    /** POST /api/v1/posts — Créer un post */
    #[Route('', methods: ['POST'])]
    public function create(Request $request, RateLimiterFactory $createContentLimiter): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_USER');

        /** @var User $user */
        $user = $this->getUser();

        $limiter = $createContentLimiter->create((string) $user->getId());
        if (!$limiter->consume()->isAccepted()) {
            return $this->error('Trop de publications. Réessaie plus tard.', Response::HTTP_TOO_MANY_REQUESTS);
        }

        $data = $this->decodeJson($request);
        $videoUrl = isset($data['videoUrl']) ? trim((string) $data['videoUrl']) : null;
        $dto = new CreatePostRequest(
            content: $data['content'] ?? '',
            videoUrl: $videoUrl ?: null,
        );

        $errors = $this->validator->validate($dto);
        if (count($errors) > 0) {
            return $this->validationError($errors);
        }

        $post = $this->postService->create($user, $dto);

        return $this->created($this->postService->toResponse($post, $user));
    }

    /** GET /api/v1/posts/{id} — Détail d'un post */
    #[Route('/{id}', methods: ['GET'], requirements: ['id' => '\d+'])]
    public function show(int $id): JsonResponse
    {
        $post = $this->postService->getById($id);

        /** @var User|null $viewer */
        $viewer = $this->getUser();

        return $this->success($this->postService->toResponse($post, $viewer));
    }

    /** PATCH /api/v1/posts/{id} — Modifier un post */
    #[Route('/{id}', methods: ['PATCH'], requirements: ['id' => '\d+'])]
    public function update(int $id, Request $request): JsonResponse
    {
        $post = $this->postService->getById($id);
        $this->denyAccessUnlessGranted(PostVoter::EDIT, $post);

        $data = $this->decodeJson($request);
        $videoUrl = array_key_exists('videoUrl', $data) ? (is_string($data['videoUrl']) ? trim($data['videoUrl']) : null) : $post->getVideoUrl();
        $dto = new UpdatePostRequest(
            content: $data['content'] ?? '',
            videoUrl: $videoUrl ?: null,
        );

        $errors = $this->validator->validate($dto);
        if (count($errors) > 0) {
            return $this->validationError($errors);
        }

        $post = $this->postService->update($post, $dto);

        /** @var User $user */
        $user = $this->getUser();

        return $this->success($this->postService->toResponse($post, $user));
    }

    /** DELETE /api/v1/posts/{id} — Supprimer un post */
    #[Route('/{id}', methods: ['DELETE'], requirements: ['id' => '\d+'])]
    public function delete(int $id): JsonResponse
    {
        $post = $this->postService->getById($id);
        $this->denyAccessUnlessGranted(PostVoter::DELETE, $post);

        $this->postService->delete($post);

        return $this->noContent();
    }

    /** POST /api/v1/posts/{id}/like — Liker */
    #[Route('/{id}/like', methods: ['POST'], requirements: ['id' => '\d+'])]
    public function like(int $id, RateLimiterFactory $socialActionLimiter): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_USER');

        /** @var User $user */
        $user = $this->getUser();

        $limiter = $socialActionLimiter->create('like_' . $user->getId());
        if (!$limiter->consume()->isAccepted()) {
            return $this->error('Trop de requêtes. Réessaie plus tard.', Response::HTTP_TOO_MANY_REQUESTS);
        }

        $post = $this->postService->getById($id);
        $this->postService->like($post, $user);

        return $this->success($this->postService->toResponse($post, $user));
    }

    /** DELETE /api/v1/posts/{id}/like — Unliker */
    #[Route('/{id}/like', methods: ['DELETE'], requirements: ['id' => '\d+'])]
    public function unlike(int $id): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_USER');

        $post = $this->postService->getById($id);

        /** @var User $user */
        $user = $this->getUser();

        $this->postService->unlike($post, $user);

        return $this->success($this->postService->toResponse($post, $user));
    }

    /** POST /api/v1/posts/{id}/repost — Reposter */
    #[Route('/{id}/repost', methods: ['POST'], requirements: ['id' => '\d+'])]
    public function repost(int $id): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_USER');

        $post = $this->postService->getById($id);

        /** @var User $user */
        $user = $this->getUser();

        $this->postService->repost($post, $user);

        return $this->success($this->postService->toResponse($post, $user));
    }

    /** DELETE /api/v1/posts/{id}/repost — Unreposter */
    #[Route('/{id}/repost', methods: ['DELETE'], requirements: ['id' => '\d+'])]
    public function unrepost(int $id): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_USER');

        $post = $this->postService->getById($id);

        /** @var User $user */
        $user = $this->getUser();

        $this->postService->unrepost($post, $user);

        return $this->success($this->postService->toResponse($post, $user));
    }

    /** POST /api/v1/posts/{id}/media — Uploader des médias sur un post */
    #[Route('/{id}/media', methods: ['POST'], requirements: ['id' => '\d+'])]
    public function uploadMedia(int $id, Request $request): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_USER');

        $post = $this->postService->getById($id);
        $this->denyAccessUnlessGranted(PostVoter::EDIT, $post);

        $files = $request->files->get('files');

        if (empty($files)) {
            return $this->error('Aucun fichier reçu.');
        }

        if (!is_array($files)) {
            $files = [$files];
        }

        $medias = $this->postMediaService->attachToPost($post, $files);

        $data = array_map(fn ($m) => [
            'id'           => $m->getId(),
            'filename'     => $m->getFilename(),
            'originalName' => $m->getOriginalName(),
            'type'         => $m->getType(),
            'mimeType'     => $m->getMimeType(),
            'size'         => $m->getSize(),
            'url'          => '/storage/' . $m->getFilename(),
            'position'     => $m->getPosition(),
        ], $medias);

        return $this->created($data);
    }

    /** DELETE /api/v1/posts/{id}/media/{mediaId} — Supprimer un média */
    #[Route('/{id}/media/{mediaId}', methods: ['DELETE'], requirements: ['id' => '\d+', 'mediaId' => '\d+'])]
    public function deleteMedia(int $id, int $mediaId): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_USER');

        $post = $this->postService->getById($id);
        $this->denyAccessUnlessGranted(PostVoter::EDIT, $post);

        $media = $this->postMediaRepository->find($mediaId);

        if ($media === null || $media->getPost()->getId() !== $post->getId()) {
            throw new NotFoundHttpException('Média introuvable.');
        }

        $this->postMediaService->delete($media);

        return $this->noContent();
    }

    /** GET /api/v1/posts/{id}/comments — Commentaires d'un post */
    #[Route('/{id}/comments', methods: ['GET'], requirements: ['id' => '\d+'])]
    public function comments(int $id): JsonResponse
    {
        $this->postService->getById($id); // vérifie existence

        return $this->success($this->commentService->getByPost($id));
    }

    /** POST /api/v1/posts/{id}/comments — Commenter un post */
    #[Route('/{id}/comments', methods: ['POST'], requirements: ['id' => '\d+'])]
    public function addComment(int $id, Request $request, RateLimiterFactory $createCommentLimiter): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_USER');

        $post = $this->postService->getById($id);

        /** @var User $user */
        $user = $this->getUser();

        $limiter = $createCommentLimiter->create((string) $user->getId());
        if (!$limiter->consume()->isAccepted()) {
            return $this->error('Trop de commentaires. Réessaie plus tard.', Response::HTTP_TOO_MANY_REQUESTS);
        }

        $data = $this->decodeJson($request);
        $dto = new CreateCommentRequest(content: $data['content'] ?? '');

        $errors = $this->validator->validate($dto);
        if (count($errors) > 0) {
            return $this->validationError($errors);
        }

        $comment = $this->commentService->create($post, $user, $dto);

        return $this->created($this->commentService->toResponse($comment));
    }

    /** POST /api/v1/posts/{id}/comments/{commentId}/replies — Répondre à un commentaire */
    #[Route('/{id}/comments/{commentId}/replies', methods: ['POST'], requirements: ['id' => '\d+', 'commentId' => '\d+'])]
    public function addReply(int $id, int $commentId, Request $request, RateLimiterFactory $createCommentLimiter): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_USER');

        $post = $this->postService->getById($id);

        /** @var User $user */
        $user = $this->getUser();

        $limiter = $createCommentLimiter->create((string) $user->getId());
        if (!$limiter->consume()->isAccepted()) {
            return $this->error('Trop de commentaires. Réessaie plus tard.', Response::HTTP_TOO_MANY_REQUESTS);
        }

        $parent = $this->commentService->findById($commentId);

        $data = $this->decodeJson($request);
        $dto = new CreateCommentRequest(content: $data['content'] ?? '');

        $errors = $this->validator->validate($dto);
        if (count($errors) > 0) {
            return $this->validationError($errors);
        }

        $reply = $this->commentService->create($post, $user, $dto, $parent);

        return $this->created($this->commentService->toResponse($reply));
    }

    private function decodeJson(Request $request): mixed
    {
        return json_decode($request->getContent(), true) ?? [];
    }
}
