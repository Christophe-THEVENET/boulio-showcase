<?php

declare(strict_types=1);

namespace App\Controller\Api\V1;

use App\Controller\Trait\ApiRequestTrait;
use App\DTO\Comment\CommentResponse;
use App\DTO\Comment\CreateCommentRequest;
use App\Entity\User;
use App\Service\CommentService;
use App\Service\InputValidator;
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

/** Les commentaires d'une publication, et leurs réponses. */
#[Route('/api/v1/posts/{id}/comments', requirements: ['id' => '\d{1,9}'])]
#[OA\Tag(name: 'Commentaires')]
final class PostCommentController extends AbstractController
{
    use ApiRequestTrait;

    public function __construct(
        private readonly PostService $postService,
        private readonly CommentService $commentService,
        private readonly InputValidator $inputValidator,
    ) {
    }

    #[Route('', methods: ['GET'])]
    #[OA\Response(response: 200, description: 'Les commentaires, du plus ancien au plus récent', content: new OA\JsonContent(type: 'array', items: new OA\Items(ref: new Model(type: CommentResponse::class))))]
    public function list(int $id): JsonResponse
    {
        return $this->json($this->commentService->getByPost($this->postService->getById($id)->getId()));
    }

    #[Route('', methods: ['POST'])]
    #[IsGranted('ROLE_USER')]
    #[OA\RequestBody(content: new Model(type: CreateCommentRequest::class))]
    #[OA\Response(response: 201, description: 'Commentaire publié', content: new Model(type: CommentResponse::class))]
    public function create(int $id, Request $request, #[CurrentUser] User $user, RateLimiterFactory $createCommentLimiter): JsonResponse
    {
        $post = $this->postService->getById($id);
        $this->limit($createCommentLimiter, (string) $user->getId());

        $comment = $this->commentService->create($post, $user, $this->commentRequest($request));

        return $this->json(CommentResponse::fromEntity($comment), Response::HTTP_CREATED);
    }

    #[Route('/{commentId}/replies', methods: ['POST'], requirements: ['commentId' => '\d{1,9}'])]
    #[IsGranted('ROLE_USER')]
    #[OA\RequestBody(content: new Model(type: CreateCommentRequest::class))]
    #[OA\Response(response: 201, description: 'Réponse publiée', content: new Model(type: CommentResponse::class))]
    public function reply(int $id, int $commentId, Request $request, #[CurrentUser] User $user, RateLimiterFactory $createCommentLimiter): JsonResponse
    {
        $post = $this->postService->getById($id);
        $parent = $this->commentService->findById($commentId);
        $this->limit($createCommentLimiter, (string) $user->getId());

        $reply = $this->commentService->create($post, $user, $this->commentRequest($request), $parent);

        return $this->json(CommentResponse::fromEntity($reply), Response::HTTP_CREATED);
    }

    private function commentRequest(Request $request): CreateCommentRequest
    {
        $commentRequest = new CreateCommentRequest(content: $this->text($this->decodeJson($request), 'content'));
        $this->inputValidator->validate($commentRequest);

        return $commentRequest;
    }
}
