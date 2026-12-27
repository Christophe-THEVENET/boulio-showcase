<?php

declare(strict_types=1);

namespace App\DTO\Post;

use App\Entity\PostMedia;

/** Fichier joint à un post (image ou document), rendu avec le post comme après un envoi. */
final readonly class PostMediaResponse
{
    public function __construct(
        public int $id,
        public string $filename,
        public string $originalName,
        public string $type,
        public string $mimeType,
        public int $size,
        public string $url,
        public int $position,
        /** Images seulement : la page garde leur place avant qu'elles arrivent. */
        public ?int $width,
        public ?int $height,
    ) {
    }

    public static function fromEntity(PostMedia $media): self
    {
        return new self(
            id: $media->getId(),
            filename: $media->getFilename(),
            originalName: $media->getOriginalName(),
            type: $media->getType(),
            mimeType: $media->getMimeType(),
            size: $media->getSize(),
            url: '/storage/' . $media->getFilename(),
            position: $media->getPosition(),
            width: $media->getWidth(),
            height: $media->getHeight(),
        );
    }
}
