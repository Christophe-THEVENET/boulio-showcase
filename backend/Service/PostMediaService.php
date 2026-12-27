<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Post;
use App\Entity\PostMedia;
use App\Repository\PostMediaRepository;
use Doctrine\ORM\EntityManagerInterface;
use League\Flysystem\FilesystemException;
use Symfony\Component\HttpFoundation\File\UploadedFile;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;

class PostMediaService
{
    /** Côté le plus long d'une image publiée, en pixels. */
    private const int IMAGE_MAX_SIDE = 1600;

    public function __construct(
        private readonly UploadStorage $uploads,
        private readonly ImageResizer $imageResizer,
        private readonly PostMediaRepository $postMediaRepository,
        private readonly EntityManagerInterface $em,
    ) {
    }

    /**
     * Attache des fichiers envoyés à un post.
     *
     * @param UploadedFile[] $files
     *
     * @return PostMedia[]
     *
     * @throws UnprocessableEntityHttpException si un fichier, ou leur nombre, n'est pas accepté
     */
    public function attachToPost(Post $post, array $files): array
    {
        $typedFiles = array_map(fn (UploadedFile $file): array => [$file, $this->resolveType($file)], $files);

        $positions = [
            PostMedia::TYPE_IMAGE => $this->postMediaRepository->countByPostAndType($post->getId(), PostMedia::TYPE_IMAGE),
            PostMedia::TYPE_DOCUMENT => $this->postMediaRepository->countByPostAndType($post->getId(), PostMedia::TYPE_DOCUMENT),
        ];

        // Tout se vérifie avant le premier traitement, et le nombre sur le lot entier : compté
        // fichier par fichier, il ne verrait que les médias déjà en base.
        $totals = $positions;
        foreach ($typedFiles as [$file, $type]) {
            $this->validateSize($file, $type);
            ++$totals[$type];
        }
        $this->validateQuota($totals);

        $created = [];
        foreach ($typedFiles as [$file, $type]) {
            $created[] = $this->store($post, $file, $type, $positions[$type]++);
        }

        $this->em->flush();

        return $created;
    }

    /**
     * @throws NotFoundHttpException si ce média n'est pas un de ceux du post
     */
    public function getOfPost(Post $post, int $mediaId): PostMedia
    {
        return $this->postMediaRepository->findOneBy(['id' => $mediaId, 'post' => $post])
            ?? throw new NotFoundHttpException('Média introuvable.');
    }

    /** Supprime un média, puis son fichier. */
    public function delete(PostMedia $media): void
    {
        $filename = $media->getFilename();

        $this->em->remove($media);
        $this->em->flush();

        $this->deleteFiles([$filename]);
    }

    /**
     * Les fichiers d'un post, à relever AVANT sa suppression : elle emporte les lignes, jamais le disque.
     *
     * @return string[]
     */
    public function filenamesOf(Post $post): array
    {
        return $post->getMedias()->map(static fn (PostMedia $media): string => $media->getFilename())->getValues();
    }

    /**
     * Supprime des fichiers, à appeler APRÈS la suppression en base. Elle est déjà faite : un fichier
     * récalcitrant ne doit pas la faire paraître en échec, une tâche planifiée purge les orphelins.
     *
     * @param string[] $filenames
     */
    public function deleteFiles(array $filenames): void
    {
        foreach ($filenames as $filename) {
            try {
                $this->uploads->delete($filename);
            } catch (FilesystemException) {
                // Repris par la purge des orphelins
            }
        }
    }

    private function store(Post $post, UploadedFile $file, string $type, int $position): PostMedia
    {
        // Le nom d'origine n'est qu'un libellé : sur le disque, un nom que personne ne peut deviner
        $name = bin2hex(random_bytes(16));

        $media = new PostMedia();
        $media->setOriginalName($file->getClientOriginalName());
        $media->setType($type);
        $media->setPosition($position);

        if ($type === PostMedia::TYPE_IMAGE) {
            $this->storeImage($media, $file, $name);
        } else {
            $this->storeDocument($media, $file, $name);
        }

        $post->addMedia($media);
        $this->em->persist($media);

        return $media;
    }

    /** Une image est réduite et convertie en WebP ; ses dimensions finales vont en base. */
    private function storeImage(PostMedia $media, UploadedFile $file, string $name): void
    {
        $image = $this->imageResizer->resize($file->getPathname(), self::IMAGE_MAX_SIDE, self::IMAGE_MAX_SIDE);

        $media->setFilename($name . '.' . $image['extension']);
        $media->setMimeType('image/webp');
        $media->setSize(filesize($image['path']) ?: 0);
        $media->setDimensions($image['width'], $image['height']);

        $this->uploads->saveImage($media->getFilename(), $image['path']);
        unlink($image['path']);
    }

    private function storeDocument(PostMedia $media, UploadedFile $file, string $name): void
    {
        $media->setFilename($name . '.' . ($file->guessExtension() ?? 'bin'));
        $media->setMimeType($file->getMimeType() ?? '');
        $media->setSize($file->getSize() ?: 0);

        $this->uploads->save($media->getFilename(), $file->getPathname());
    }

    /** Le type vient du contenu du fichier, jamais de son extension ni de ce qu'annonce le navigateur. */
    private function resolveType(UploadedFile $file): string
    {
        $mimeType = $file->getMimeType() ?? '';

        return match (true) {
            in_array($mimeType, PostMedia::ALLOWED_IMAGE_MIMES, true) => PostMedia::TYPE_IMAGE,
            in_array($mimeType, PostMedia::ALLOWED_DOCUMENT_MIMES, true) => PostMedia::TYPE_DOCUMENT,
            default => throw new UnprocessableEntityHttpException(sprintf('Type de fichier non autorisé : %s.', $mimeType)),
        };
    }

    /**
     * @param array<string, int> $totals nombre de médias par type, une fois le lot ajouté
     */
    private function validateQuota(array $totals): void
    {
        if ($totals[PostMedia::TYPE_IMAGE] > PostMedia::MAX_IMAGES_PER_POST) {
            throw new UnprocessableEntityHttpException(sprintf('Maximum %d images par post.', PostMedia::MAX_IMAGES_PER_POST));
        }

        if ($totals[PostMedia::TYPE_DOCUMENT] > PostMedia::MAX_DOCUMENTS_PER_POST) {
            throw new UnprocessableEntityHttpException(sprintf('Maximum %d documents par post.', PostMedia::MAX_DOCUMENTS_PER_POST));
        }
    }

    private function validateSize(UploadedFile $file, string $type): void
    {
        $maxSize = $type === PostMedia::TYPE_IMAGE ? PostMedia::MAX_IMAGE_SIZE : PostMedia::MAX_DOCUMENT_SIZE;

        if ($file->getSize() > $maxSize) {
            throw new UnprocessableEntityHttpException(sprintf('Fichier trop volumineux. Maximum %d Mo.', $maxSize / (1024 * 1024)));
        }
    }
}
