<?php

declare(strict_types=1);

namespace App\Service\Feed;

use App\DTO\PaginatedResponse;
use App\Entity\User;
use App\Enum\FeedSort;
use App\Repository\BlockRepository;
use App\Service\PostResponseFactory;
use Psr\Container\ContainerInterface;
use Symfony\Component\DependencyInjection\Attribute\AutowireLocator;

/** Le fil des publications. Ce qui vaut pour tous les tris est ici ; ce qui les distingue, dans leur stratégie. */
final readonly class FeedService
{
    private const int PER_PAGE = 20;

    public function __construct(
        #[AutowireLocator(FeedStrategy::class)]
        private ContainerInterface $strategies,
        private BlockRepository $blockRepository,
        private PostResponseFactory $responseFactory,
    ) {
    }

    public function getPage(FeedSort $sort, int $page, ?User $viewer): PaginatedResponse
    {
        $strategy = $this->strategies->get($sort->value);
        \assert($strategy instanceof FeedStrategy);

        $excludedUserIds = $viewer !== null ? $this->blockRepository->findAllBlockedIdsBetween($viewer) : [];
        [$posts, $total] = $strategy->page($viewer, $excludedUserIds, self::PER_PAGE, ($page - 1) * self::PER_PAGE);

        return PaginatedResponse::of($this->responseFactory->createAll($posts, $viewer), $page, self::PER_PAGE, $total);
    }
}
