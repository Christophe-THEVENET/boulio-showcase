<?php

declare(strict_types=1);

namespace App\Controller\Api\V1;

use App\DTO\Post\PostMediaResponse;
use App\Entity\User;
use App\Security\PostVoter;
use App\Service\PostMediaService;
use App\Service\PostService;
use App\Service\UploadRateLimiter;
use Nelmio\ApiDocBundle\Attribute\Model;
use OpenApi\Attributes as OA;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\File\UploadedFile;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/** Les photos et les documents d'une publication, que seul son auteur ajoute ou retire. */
#[Route('/api/v1/posts/{id}/media', requirements: ['id' => '\d{1,9}'])]
#[IsGranted('ROLE_USER')]
#[OA\Tag(name: 'Médias')]
final class PostMediaController extends AbstractController
{
    public function __construct(
        private readonly PostService $postService,
        private readonly PostMediaService $mediaService,
        private readonly UploadRateLimiter $uploadRateLimiter,
    ) {
    }

    #[Route('', methods: ['POST'])]
    #[OA\Response(response: 201, description: 'Fichiers joints', content: new OA\JsonContent(type: 'array', items: new OA\Items(ref: new Model(type: PostMediaResponse::class))))]
    public function upload(int $id, Request $request, #[CurrentUser] User $user): JsonResponse
    {
        $post = $this->postService->getById($id);
        $this->denyAccessUnlessGranted(PostVoter::EDIT, $post);

        $files = $this->files($request);
        $this->uploadRateLimiter->consume($user, $files);

        $medias = $this->mediaService->attachToPost($post, $files);

        return $this->json(array_map(PostMediaResponse::fromEntity(...), $medias), Response::HTTP_CREATED);
    }

    #[Route('/{mediaId}', methods: ['DELETE'], requirements: ['mediaId' => '\d{1,9}'])]
    #[OA\Response(response: 204, description: 'Fichier retiré')]
    public function delete(int $id, int $mediaId): JsonResponse
    {
        $post = $this->postService->getById($id);
        $this->denyAccessUnlessGranted(PostVoter::EDIT, $post);

        $this->mediaService->delete($this->mediaService->getOfPost($post, $mediaId));

        return $this->json(null, Response::HTTP_NO_CONTENT);
    }

    /**
     * Un champ files[][] imbriqué n'est pas un fichier : refusé ici plutôt qu'en erreur de type au fond du
     * service. isValid() écarte aussi tout fichier que PHP n'a pas reçu lui-même.
     *
     * @return UploadedFile[]
     */
    private function files(Request $request): array
    {
        $files = (array) ($request->files->get('files') ?? []);

        foreach ($files as $file) {
            if (!$file instanceof UploadedFile || !$file->isValid()) {
                throw new UnprocessableEntityHttpException('Fichier invalide.');
            }
        }

        return $files !== [] ? $files : throw new UnprocessableEntityHttpException('Aucun fichier reçu.');
    }
}
