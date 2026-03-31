<?php

declare(strict_types=1);

namespace App\DTO\Post;

use Symfony\Component\Validator\Constraints as Assert;

final class UpdatePostRequest
{
    public function __construct(
        #[Assert\NotBlank(message: 'Le contenu ne peut pas être vide.')]
        #[Assert\Length(min: 1, max: 2000, maxMessage: 'Le contenu ne peut pas dépasser 2000 caractères.')]
        public string $content = '',

        #[Assert\Length(max: 500, maxMessage: "L'URL vidéo ne peut pas dépasser 500 caractères.")]
        #[Assert\Regex(
            pattern: '/^https?:\/\/(www\.)?(youtube\.com|youtu\.be|dailymotion\.com|dai\.ly)\//i',
            message: 'Seules les URLs YouTube et Dailymotion sont acceptées.',
        )]
        public ?string $videoUrl = null,
    ) {
    }
}
