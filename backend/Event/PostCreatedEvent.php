<?php

declare(strict_types=1);

namespace App\Event;

use App\Entity\Post;
use Symfony\Contracts\EventDispatcher\Event;

/**
 * Un membre vient de publier un post.
 */
final class PostCreatedEvent extends Event
{
    public function __construct(
        public readonly Post $post,
    ) {
    }
}
