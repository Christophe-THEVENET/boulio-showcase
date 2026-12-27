<?php

declare(strict_types=1);

namespace App\Controller\Api\V1;

use App\Controller\Trait\ApiRequestTrait;
use App\DTO\Post\PostResponse;
use App\Entity\User;
use App\Service\PostReactionService;
use App\Service\PostResponseFactory;
use App\Service\PostService;
use Nelmio\ApiDocBundle\Attribute\Model;
use OpenApi\Attributes as OA;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\RateLimiter\RateLimiterFactory;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/** Aimer et repartager : POST pose la réaction, DELETE la retire, et chacun peut être rejoué sans effet. */
#[Route('/api/v1/posts/{id}', requirements: ['id' => '\d{1,9}'])]
#[IsGranted('ROLE_USER')]
#[OA\Tag(name: 'Réactions')]
#[OA\Response(response: 200, description: 'La publication et ses compteurs à jour', content: new Model(type: PostResponse::class))]
final class PostReactionController extends AbstractController
{
    use ApiRequestTrait;

    public function __construct(
        private readonly PostService $postService,
        private readonly PostReactionService $reactionService,
        private readonly PostResponseFactory $responseFactory,
    ) {
    }

    #[Route('/like', methods: ['POST'])]
    public function like(int $id, #[CurrentUser] User $user, RateLimiterFactory $socialActionLimiter): JsonResponse
    {
        $this->limit($socialActionLimiter, 'like_' . $user->getId());

        $post = $this->postService->getById($id);
        $this->reactionService->like($post, $user);

        return $this->json($this->responseFactory->create($post, $user));
    }

    #[Route('/like', methods: ['DELETE'])]
    public function unlike(int $id, #[CurrentUser] User $user): JsonResponse
    {
        $post = $this->postService->getById($id);
        $this->reactionService->unlike($post, $user);

        return $this->json($this->responseFactory->create($post, $user));
    }

    #[Route('/repost', methods: ['POST'])]
    public function repost(int $id, #[CurrentUser] User $user, RateLimiterFactory $socialActionLimiter): JsonResponse
    {
        $this->limit($socialActionLimiter, 'repost_' . $user->getId());

        $post = $this->postService->getById($id);
        $this->reactionService->repost($post, $user);

        return $this->json($this->responseFactory->create($post, $user));
    }

    #[Route('/repost', methods: ['DELETE'])]
    public function unrepost(int $id, #[CurrentUser] User $user): JsonResponse
    {
        $post = $this->postService->getById($id);
        $this->reactionService->unrepost($post, $user);

        return $this->json($this->responseFactory->create($post, $user));
    }
}
