<?php

declare(strict_types=1);

namespace App\EventSubscriber;

use App\Event\PostCreatedEvent;
use Psr\Log\LoggerInterface;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\Mercure\HubInterface;
use Symfony\Component\Mercure\Update;

/** Annonce un nouveau post sur le topic Mercure `feed/new-post` : les pages ouvertes proposent de l'afficher. */
class PostCreatedSubscriber implements EventSubscriberInterface
{
    public function __construct(
        private readonly HubInterface $hub,
        private readonly LoggerInterface $logger,
    ) {
    }

    public static function getSubscribedEvents(): array
    {
        return [
            PostCreatedEvent::class => 'onPostCreated',
        ];
    }

    public function onPostCreated(PostCreatedEvent $event): void
    {
        $author = $event->post->getUser();

        try {
            $this->hub->publish(new Update('feed/new-post', json_encode([
                'postId' => $event->post->getId(),
                'authorId' => $author->getId(),
                'authorDisplayName' => $author->getDisplayName(),
            ], JSON_THROW_ON_ERROR)));
        } catch (\Throwable $exception) {
            // Le post est déjà enregistré : un hub en panne ne doit pas le faire croire perdu
            $this->logger->error('Annonce d\'un nouveau post impossible.', ['exception' => $exception]);
        }
    }
}
