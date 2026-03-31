<?php

declare(strict_types=1);

namespace App\EventSubscriber;

use App\Entity\Notification;
use App\Event\PostLikedEvent;
use App\Service\NotificationService;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;

class PostLikedSubscriber implements EventSubscriberInterface
{
    public function __construct(
        private readonly NotificationService $notificationService,
    ) {}

    public static function getSubscribedEvents(): array
    {
        return [
            PostLikedEvent::class => 'onPostLiked',
        ];
    }

    public function onPostLiked(PostLikedEvent $event): void
    {
        $post = $event->post;
        $liker = $event->liker;
        $recipient = $post->getUser();

        // Do not notify the user for their own action
        if ($recipient->getId() === $liker->getId()) {
            return;
        }

        $this->notificationService->create(
            recipient: $recipient,
            type: Notification::TYPE_LIKE,
            data: [
                'likerPseudo' => $liker->getPseudo(),
                'actorPseudo' => $liker->getPseudo(),
                'actorAvatar' => $liker->getAvatarUrl(),
                'postId' => $post->getId(),
                'postExcerpt' => mb_substr($post->getContent() ?? '', 0, 100),
            ],
        );
    }
}
