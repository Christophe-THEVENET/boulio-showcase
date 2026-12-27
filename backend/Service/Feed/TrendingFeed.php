<?php

declare(strict_types=1);

namespace App\Service\Feed;

use App\Entity\User;
use App\Enum\FeedSort;
use App\Repository\PostRepository;
use Symfony\Component\DependencyInjection\Attribute\AsTaggedItem;

/** Tous les posts, ceux qui font réagir en ce moment d'abord. */
#[AsTaggedItem(FeedSort::Trending->value)]
final readonly class TrendingFeed implements FeedStrategy
{
    public function __construct(private PostRepository $postRepository)
    {
    }

    public function page(?User $viewer, array $excludedUserIds, int $limit, int $offset): array
    {
        return $this->postRepository->findTrending($excludedUserIds, $limit, $offset);
    }
}
