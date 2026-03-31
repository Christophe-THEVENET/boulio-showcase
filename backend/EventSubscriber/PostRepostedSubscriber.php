<?php

declare(strict_types=1);

namespace App\EventSubscriber;

use App\Entity\Notification;
use App\Event\PostRepostedEvent;
use App\Service\NotificationService;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;

class PostRepostedSubscriber implements EventSubscriberInterface
{
    public function __construct(
        private readonly NotificationService $notificationService,
    ) {}

    public static function getSubscribedEvents(): array
    {
        return [
            PostRepostedEvent::class => 'onPostReposted',
        ];
    }

    public function onPostReposted(PostRepostedEvent $event): void
    {
        $originalPost = $event->originalPost;
        $reposter = $event->reposter;
        $recipient = $originalPost->getUser();

        // Do not notify the user for their own action
        if ($recipient->getId() === $reposter->getId()) {
            return;
        }

        $this->notificationService->create(
            recipient: $recipient,
            type: Notification::TYPE_REPOST,
            data: [
                'reposterPseudo' => $reposter->getPseudo(),
                'actorPseudo' => $reposter->getPseudo(),
                'actorAvatar' => $reposter->getAvatarUrl(),
                'postId' => $originalPost->getId(),
                'postExcerpt' => mb_substr($originalPost->getContent() ?? '', 0, 100),
            ],
        );
    }
}
