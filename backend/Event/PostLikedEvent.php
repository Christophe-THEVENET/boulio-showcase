<?php

declare(strict_types=1);

namespace App\Event;

use App\Entity\Post;
use App\Entity\User;
use Symfony\Contracts\EventDispatcher\Event;

/**
 * Un membre vient d'aimer un post.
 */
final class PostLikedEvent extends Event
{
    public function __construct(
        public readonly Post $post,
        public readonly User $liker,
    ) {
    }
}
