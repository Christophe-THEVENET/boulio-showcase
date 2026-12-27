<?php

declare(strict_types=1);

namespace App\DTO\Post;

use Symfony\Component\Validator\Constraints as Assert;

/** Ce qu'un membre écrit dans un post, à la création comme à la modification. Ses fichiers partent à part. */
final readonly class PostRequest
{
    public function __construct(
        #[Assert\NotBlank(message: 'Le contenu ne peut pas être vide.')]
        #[Assert\Length(max: 2000, maxMessage: 'Le contenu ne peut pas dépasser {{ limit }} caractères.')]
        public string $content,
        #[Assert\Length(max: 500, maxMessage: "L'URL vidéo ne peut pas dépasser {{ limit }} caractères.")]
        #[Assert\Regex(
            pattern: '/^https?:\/\/(www\.)?(youtube\.com|youtu\.be|dailymotion\.com|dai\.ly)\//i',
            message: 'Seules les URLs YouTube et Dailymotion sont acceptées.',
        )]
        public ?string $videoUrl,
    ) {
    }
}
