<?php

declare(strict_types=1);

namespace App\DTO\Comment;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class CreateCommentRequest
{
    public function __construct(
        #[Assert\NotBlank(message: 'Le commentaire ne peut pas être vide.')]
        #[Assert\Length(max: 1000, maxMessage: 'Le commentaire ne peut pas dépasser {{ limit }} caractères.')]
        public string $content,
    ) {
    }
}
