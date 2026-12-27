<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\BannedWord;
use App\Repository\BannedWordRepository;
use Psr\Log\LoggerInterface;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;
use Symfony\Contracts\Cache\CacheInterface;

/**
 * Refuse les mots interdits.
 *
 * La liste est lue en base au premier contrôle, puis gardée dans Redis sans expiration : l'admin la
 * recharge quand elle change (`reloadBannedWords`).
 */
class ModerationService
{
    private const string CACHE_KEY = 'moderation.banned_words';

    /** Une lettre ou un chiffre, accents compris : de quoi reconnaître un mot entier. */
    private const string WORD_CHARACTER = '[a-z0-9àâäéèêëîïôöùûüÿç]';

    public function __construct(
        private readonly BannedWordRepository $bannedWordRepository,
        private readonly CacheInterface $cache,
        private readonly LoggerInterface $logger,
    ) {
    }

    /** À appeler après l'ajout ou le retrait d'un mot. */
    public function reloadBannedWords(): void
    {
        $this->cache->delete(self::CACHE_KEY);
        $this->getBannedWords();
    }

    /**
     * Cherche un mot interdit entier : « con » ne doit pas bloquer « concours ».
     *
     * @return array{blocked: bool, reason: string, matchedWord: string|null}
     */
    public function shouldBlock(string $content): array
    {
        $normalised = mb_strtolower($content);

        foreach ($this->getBannedWords() as $word) {
            $pattern = sprintf('/(?<!%1$s)%2$s(?!%1$s)/u', self::WORD_CHARACTER, preg_quote($word, '/'));

            if (preg_match($pattern, $normalised) === 1) {
                $this->logger->info('Contenu refusé par le filtre des mots interdits.', ['word' => $word]);

                return ['blocked' => true, 'reason' => 'Votre message contient un mot interdit.', 'matchedWord' => $word];
            }
        }

        return ['blocked' => false, 'reason' => '', 'matchedWord' => null];
    }

    /**
     * Le même filtre pour tout ce qui se publie : posts, commentaires, forum, messages privés.
     *
     * @throws UnprocessableEntityHttpException
     */
    public function assertAllowed(string $content): void
    {
        if ($this->shouldBlock($content)['blocked']) {
            throw new UnprocessableEntityHttpException('Ce contenu contient un mot interdit.');
        }
    }

    /**
     * @return string[] en minuscules
     */
    private function getBannedWords(): array
    {
        return $this->cache->get(self::CACHE_KEY, fn (): array => array_map(
            static fn (BannedWord $bannedWord): string => mb_strtolower($bannedWord->getWord()),
            $this->bannedWordRepository->findAll(),
        ));
    }
}
