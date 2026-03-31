<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Post;
use App\Entity\PostMedia;
use App\Repository\PostMediaRepository;
use Doctrine\ORM\EntityManagerInterface;
use League\Flysystem\FilesystemOperator;
use Symfony\Component\HttpFoundation\File\UploadedFile;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;

class PostMediaService
{
    public function __construct(
        private readonly FilesystemOperator $defaultStorage,
        private readonly PostMediaRepository $postMediaRepository,
        private readonly EntityManagerInterface $em,
    ) {
    }

    /**
     * Attache une liste de fichiers uploadés à un post.
     *
     * @param UploadedFile[] $files
     * @return PostMedia[]
     */
    public function attachToPost(Post $post, array $files): array
    {
        $created = [];

        foreach ($files as $file) {
            $created[] = $this->processSingleFile($post, $file);
        }

        $this->em->flush();

        return $created;
    }

    /**
     * Supprime un média (fichier physique + entité).
     */
    public function delete(PostMedia $media): void
    {
        $filename = $media->getFilename();

        $this->em->remove($media);
        $this->em->flush();

        if ($this->defaultStorage->fileExists($filename)) {
            $this->defaultStorage->delete($filename);
        }
    }

    /**
     * Supprime tous les fichiers physiques d'un post (appelé avant suppression du post).
     */
    public function deleteAllForPost(Post $post): void
    {
        foreach ($post->getMedias() as $media) {
            $filename = $media->getFilename();
            if ($this->defaultStorage->fileExists($filename)) {
                $this->defaultStorage->delete($filename);
            }
        }
    }

    // ── Private ──────────────────────────────────────────────────────────────

    private function processSingleFile(Post $post, UploadedFile $file): PostMedia
    {
        $mimeType = $file->getMimeType() ?? '';
        $type     = $this->resolveType($mimeType);

        $this->validateQuota($post, $type);
        $this->validateSize($file, $type);

        $extension    = $file->guessExtension() ?? 'bin';
        $filename     = sprintf('%s.%s', $this->generateUuid(), $extension);
        $originalName = $file->getClientOriginalName();
        $position     = $this->nextPosition($post, $type);

        $stream = fopen($file->getPathname(), 'r');
        if ($stream === false) {
            throw new BadRequestHttpException('Impossible de lire le fichier.');
        }

        $this->defaultStorage->writeStream($filename, $stream);

        if (is_resource($stream)) {
            fclose($stream);
        }

        $media = new PostMedia();
        $media->setFilename($filename);
        $media->setOriginalName($originalName);
        $media->setType($type);
        $media->setMimeType($mimeType);
        $media->setSize($file->getSize() ?: 0);
        $media->setPosition($position);

        $post->addMedia($media);
        $this->em->persist($media);

        return $media;
    }

    private function resolveType(string $mimeType): string
    {
        if (in_array($mimeType, PostMedia::ALLOWED_IMAGE_MIMES, true)) {
            return PostMedia::TYPE_IMAGE;
        }

        if (in_array($mimeType, PostMedia::ALLOWED_DOCUMENT_MIMES, true)) {
            return PostMedia::TYPE_DOCUMENT;
        }

        throw new UnprocessableEntityHttpException(
            sprintf('Type de fichier non autorisé : %s.', $mimeType)
        );
    }

    private function validateQuota(Post $post, string $type): void
    {
        $existing = $this->postMediaRepository->countByPostAndType($post->getId(), $type);

        if ($type === PostMedia::TYPE_IMAGE && $existing >= PostMedia::MAX_IMAGES_PER_POST) {
            throw new UnprocessableEntityHttpException(
                sprintf('Maximum %d images par post.', PostMedia::MAX_IMAGES_PER_POST)
            );
        }

        if ($type === PostMedia::TYPE_DOCUMENT && $existing >= PostMedia::MAX_DOCUMENTS_PER_POST) {
            throw new UnprocessableEntityHttpException(
                sprintf('Maximum %d document par post.', PostMedia::MAX_DOCUMENTS_PER_POST)
            );
        }
    }

    private function validateSize(UploadedFile $file, string $type): void
    {
        $maxSize = $type === PostMedia::TYPE_IMAGE
            ? PostMedia::MAX_IMAGE_SIZE
            : PostMedia::MAX_DOCUMENT_SIZE;

        if ($file->getSize() > $maxSize) {
            $maxMb = $maxSize / (1024 * 1024);
            throw new UnprocessableEntityHttpException(
                sprintf('Fichier trop volumineux. Maximum %d Mo.', $maxMb)
            );
        }
    }

    private function nextPosition(Post $post, string $type): int
    {
        return $this->postMediaRepository->countByPostAndType($post->getId(), $type);
    }

    private function generateUuid(): string
    {
        return bin2hex(random_bytes(16));
    }
}
