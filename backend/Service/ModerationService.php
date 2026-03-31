<?php

declare(strict_types=1);

namespace App\Service;

use App\Repository\BannedWordRepository;
use Psr\Cache\CacheItemPoolInterface;
use Psr\Log\LoggerInterface;

/**
 * Handles content moderation via a Redis-backed banned words set.
 *
 * The banned words list is loaded once from the database into a cache item
 * and reused on subsequent calls. Invalidate the cache key to force a reload
 * (e.g. after adding/removing banned words in the admin panel).
 */
class ModerationService
{
    private const CACHE_KEY = 'moderation.banned_words';
    private const CACHE_TTL = 0; // permanent until explicitly invalidated

    public function __construct(
        private readonly BannedWordRepository $bannedWordRepository,
        private readonly CacheItemPoolInterface $cache,
        private readonly LoggerInterface $logger,
    ) {}

    /**
     * Forces a reload of the banned words list from the database into cache.
     * Call this after adding or deleting a BannedWord entity.
     */
    public function reloadBannedWords(): void
    {
        $this->cache->deleteItem(self::CACHE_KEY);
        $this->getBannedWords();
    }

    /**
     * @return array{blocked: bool, reason: string, matchedWord: string|null}
     */
    public function shouldBlock(string $content): array
    {
        $normalised = mb_strtolower($content);

        foreach ($this->getBannedWords() as $word) {
            if (str_contains($normalised, $word)) {
                $this->logger->info('Chat message blocked by banned words filter.', [
                    'word' => $word,
                ]);

                return ['blocked' => true, 'reason' => 'Votre message contient un mot interdit.', 'matchedWord' => $word];
            }
        }

        return ['blocked' => false, 'reason' => '', 'matchedWord' => null];
    }

    /**
     * Returns the banned words list, loading from DB and caching if needed.
     *
     * @return string[]
     */
    private function getBannedWords(): array
    {
        $item = $this->cache->getItem(self::CACHE_KEY);

        if (!$item->isHit()) {
            $words = array_map(
                static fn($bw) => mb_strtolower($bw->getWord()),
                $this->bannedWordRepository->findAll(),
            );

            $item->set($words);
            if (self::CACHE_TTL > 0) {
                $item->expiresAfter(self::CACHE_TTL);
            }
            $this->cache->save($item);

            return $words;
        }

        return $item->get();
    }
}
