<?php

declare(strict_types=1);

namespace App\Service\Feed;

use App\Entity\User;
use App\Enum\FeedSort;
use App\Repository\PostRepository;
use Symfony\Component\DependencyInjection\Attribute\AsTaggedItem;

/** Tous les posts, du plus récent au plus ancien. */
#[AsTaggedItem(FeedSort::Chrono->value)]
final readonly class ChronoFeed implements FeedStrategy
{
    public function __construct(private PostRepository $postRepository)
    {
    }

    public function page(?User $viewer, array $excludedUserIds, int $limit, int $offset): array
    {
        return $this->postRepository->findChronoFeed($excludedUserIds, $limit, $offset);
    }
}
