<?php

declare(strict_types=1);

namespace App\EventSubscriber;

use App\Entity\Notification;
use App\Event\PostCommentedEvent;
use App\Service\NotificationService;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;

class PostCommentedSubscriber implements EventSubscriberInterface
{
    public function __construct(
        private readonly NotificationService $notificationService,
    ) {}

    public static function getSubscribedEvents(): array
    {
        return [
            PostCommentedEvent::class => 'onPostCommented',
        ];
    }

    public function onPostCommented(PostCommentedEvent $event): void
    {
        $post = $event->post;
        $commenter = $event->commenter;
        $comment = $event->comment;
        $recipient = $post->getUser();

        // Do not notify the user for their own action
        if ($recipient->getId() === $commenter->getId()) {
            return;
        }

        $this->notificationService->create(
            recipient: $recipient,
            type: Notification::TYPE_COMMENT,
            data: [
                'commenterPseudo' => $commenter->getPseudo(),
                'actorPseudo' => $commenter->getPseudo(),
                'actorAvatar' => $commenter->getAvatarUrl(),
                'postId' => $post->getId(),
                'commentExcerpt' => mb_substr($comment->getContent() ?? '', 0, 100),
            ],
        );
    }
}
