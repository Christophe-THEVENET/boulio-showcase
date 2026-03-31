<?php

declare(strict_types=1);

namespace App\Event;

use App\Entity\Post;
use App\Entity\User;
use Symfony\Contracts\EventDispatcher\Event;

/**
 * Dispatched when a user reposts a post.
 */
final class PostRepostedEvent extends Event
{
    public function __construct(
        public readonly Post $originalPost,
        public readonly User $reposter,
    ) {}
}
