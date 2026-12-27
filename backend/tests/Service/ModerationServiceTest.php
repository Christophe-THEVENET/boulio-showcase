<?php

declare(strict_types=1);

namespace App\Tests\Service;

use App\Entity\BannedWord;
use App\Repository\BannedWordRepository;
use App\Service\ModerationService;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Psr\Log\NullLogger;
use Symfony\Component\Cache\Adapter\ArrayAdapter;

final class ModerationServiceTest extends TestCase
{
    #[DataProvider('contents')]
    public function testOnlyAWholeWordIsBlocked(string $content, ?string $matchedWord): void
    {
        $result = $this->moderation('Con', 'c++')->shouldBlock($content);

        self::assertSame($matchedWord !== null, $result['blocked']);
        self::assertSame($matchedWord, $result['matchedWord']);
    }

    /** @return iterable<string, array{string, string|null}> */
    public static function contents(): iterable
    {
        yield 'le mot seul' => ['con', 'con'];
        yield 'en majuscules, suivi de ponctuation' => ['Quel CON !', 'con'];
        yield 'au milieu d\'un autre mot' => ['Le concours de dimanche', null];
        yield 'collé à une lettre accentuée' => ['éconçu', null];
        yield 'un mot fait de signes, lu tel quel' => ['du c++ ici', 'c++'];
        yield 'rien à redire' => ['Belle partie', null];
    }

    public function testTheListIsReadOnceThenAgainWhenItChanges(): void
    {
        $repository = $this->createMock(BannedWordRepository::class);
        $repository->expects(self::exactly(2))->method('findAll')->willReturn([]);
        $moderation = new ModerationService($repository, new ArrayAdapter(), new NullLogger());

        $moderation->shouldBlock('un');
        $moderation->shouldBlock('deux');
        $moderation->reloadBannedWords();
        $moderation->shouldBlock('trois');
    }

    private function moderation(string ...$words): ModerationService
    {
        $repository = $this->createStub(BannedWordRepository::class);
        $repository->method('findAll')->willReturn(array_map(
            static fn (string $word): BannedWord => (new BannedWord())->setWord($word),
            $words,
        ));

        return new ModerationService($repository, new ArrayAdapter(), new NullLogger());
    }
}
