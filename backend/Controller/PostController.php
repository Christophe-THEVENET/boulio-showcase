<?php

declare(strict_types=1);

namespace App\Controller\Api\V1;

use App\Controller\Trait\ApiRequestTrait;
use App\DTO\PaginatedResponse;
use App\DTO\Post\PostRequest;
use App\DTO\Post\PostResponse;
use App\Entity\User;
use App\Enum\FeedSort;
use App\Security\PostVoter;
use App\Service\Feed\FeedService;
use App\Service\InputValidator;
use App\Service\PostResponseFactory;
use App\Service\PostService;
use Nelmio\ApiDocBundle\Attribute\Model;
use OpenApi\Attributes as OA;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\RateLimiter\RateLimiterFactory;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/** Les publications elles-mêmes. Réactions, médias et commentaires ont chacun leur contrôleur. */
#[Route('/api/v1/posts')]
#[OA\Tag(name: 'Publications')]
final class PostController extends AbstractController
{
    use ApiRequestTrait;

    public function __construct(
        private readonly PostService $postService,
        private readonly FeedService $feedService,
        private readonly PostResponseFactory $responseFactory,
        private readonly InputValidator $inputValidator,
    ) {
    }

    #[Route('', methods: ['GET'])]
    #[OA\Parameter(name: 'sort', in: 'query', schema: new OA\Schema(type: 'string', enum: FeedSort::class))]
    #[OA\Response(response: 200, description: 'Une page du fil', content: new Model(type: PaginatedResponse::class))]
    public function feed(Request $request, #[CurrentUser] ?User $viewer): JsonResponse
    {
        $sort = FeedSort::tryFrom($request->query->getString('sort')) ?? FeedSort::Chrono;
        $response = $this->json($this->feedService->getPage($sort, $this->page($request), $viewer));

        // Le même fil pour tous les visiteurs : un cache partagé peut le servir
        return $viewer === null ? $response->setPublic()->setMaxAge(30) : $response;
    }

    #[Route('', methods: ['POST'])]
    #[IsGranted('ROLE_USER')]
    #[OA\RequestBody(content: new Model(type: PostRequest::class))]
    #[OA\Response(response: 201, description: 'Publication créée', content: new Model(type: PostResponse::class))]
    public function create(Request $request, #[CurrentUser] User $user, RateLimiterFactory $createContentLimiter): JsonResponse
    {
        $this->limit($createContentLimiter, (string) $user->getId());

        $post = $this->postService->create($user, $this->postRequest($request));

        return $this->json($this->responseFactory->create($post, $user), Response::HTTP_CREATED);
    }

    #[Route('/{id}', methods: ['GET'], requirements: ['id' => '\d{1,9}'])]
    #[OA\Response(response: 200, description: 'Une publication', content: new Model(type: PostResponse::class))]
    public function show(int $id, #[CurrentUser] ?User $viewer): JsonResponse
    {
        return $this->json($this->responseFactory->create($this->postService->getById($id), $viewer));
    }

    #[Route('/{id}', methods: ['PATCH'], requirements: ['id' => '\d{1,9}'])]
    #[IsGranted('ROLE_USER')]
    #[OA\RequestBody(content: new Model(type: PostRequest::class))]
    #[OA\Response(response: 200, description: 'Publication modifiée', content: new Model(type: PostResponse::class))]
    public function update(int $id, Request $request, #[CurrentUser] User $user, RateLimiterFactory $editContentLimiter): JsonResponse
    {
        $post = $this->postService->getById($id);
        $this->denyAccessUnlessGranted(PostVoter::EDIT, $post);
        $this->limit($editContentLimiter, (string) $user->getId());

        $this->postService->update($post, $this->postRequest($request, $post->getVideoUrl()));

        return $this->json($this->responseFactory->create($post, $user));
    }

    #[Route('/{id}', methods: ['DELETE'], requirements: ['id' => '\d{1,9}'])]
    #[IsGranted('ROLE_USER')]
    #[OA\Response(response: 204, description: 'Publication supprimée')]
    public function delete(int $id): JsonResponse
    {
        $post = $this->postService->getById($id);
        $this->denyAccessUnlessGranted(PostVoter::DELETE, $post);

        $this->postService->delete($post);

        return $this->json(null, Response::HTTP_NO_CONTENT);
    }

    /** @param string|null $currentVideoUrl gardée si le champ est absent ; un null explicite la retire */
    private function postRequest(Request $request, ?string $currentVideoUrl = null): PostRequest
    {
        $data = $this->decodeJson($request);
        $postRequest = new PostRequest(
            content: $this->text($data, 'content'),
            videoUrl: array_key_exists('videoUrl', $data) ? $this->optionalText($data, 'videoUrl') : $currentVideoUrl,
        );
        $this->inputValidator->validate($postRequest);

        return $postRequest;
    }
}
