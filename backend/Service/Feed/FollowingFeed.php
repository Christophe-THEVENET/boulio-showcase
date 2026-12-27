<?php

declare(strict_types=1);

namespace App\Service\Feed;

use App\Entity\User;
use App\Enum\FeedSort;
use App\Repository\FollowRepository;
use App\Repository\PostRepository;
use Symfony\Component\DependencyInjection\Attribute\AsTaggedItem;
use Symfony\Component\HttpKernel\Exception\UnauthorizedHttpException;

/** Les posts des membres que suit le lecteur, qui doit donc être connecté. */
#[AsTaggedItem(FeedSort::Following->value)]
final readonly class FollowingFeed implements FeedStrategy
{
    public function __construct(
        private PostRepository $postRepository,
        private FollowRepository $followRepository,
    ) {
    }

    public function page(?User $viewer, array $excludedUserIds, int $limit, int $offset): array
    {
        if ($viewer === null) {
            throw new UnauthorizedHttpException('Cookie', 'Connecte-toi pour voir tes abonnements.');
        }

        $followedIds = array_values(array_diff($this->followRepository->findFollowingIds($viewer), $excludedUserIds));

        return $this->postRepository->findByAuthors($followedIds, $limit, $offset);
    }
}
