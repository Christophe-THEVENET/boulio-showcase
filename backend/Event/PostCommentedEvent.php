<?php

declare(strict_types=1);

namespace App\Event;

use App\Entity\Comment;
use App\Entity\Post;
use App\Entity\User;
use Symfony\Contracts\EventDispatcher\Event;

/**
 * Un membre vient de commenter un post.
 */
final class PostCommentedEvent extends Event
{
    public function __construct(
        public readonly Post $post,
        public readonly Comment $comment,
        public readonly User $commenter,
    ) {
    }
}
