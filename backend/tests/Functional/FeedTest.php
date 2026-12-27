<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\Comment;
use App\Entity\Follow;
use Doctrine\Bundle\DoctrineBundle\Middleware\BacktraceDebugDataHolder;
use PHPUnit\Framework\Attributes\DataProvider;

final class FeedTest extends ApiTestCase
{
    private const int POSTS = 10;

    /** Dix publications de dix auteurs : une requête par auteur ou par publication se verrait tout de suite. */
    #[DataProvider('sorts')]
    public function testTheNumberOfQueriesDoesNotFollowTheNumberOfPosts(string $sort): void
    {
        for ($i = 0; $i < self::POSTS; ++$i) {
            $this->postBy($this->member());
        }

        self::assertLessThan(self::POSTS, $this->countQueries("/posts?sort=$sort"));
        self::assertGreaterThanOrEqual(self::POSTS, count($this->json()['data']));
    }

    /** @return iterable<array{string}> */
    public static function sorts(): iterable
    {
        yield 'récents' => ['chrono'];
        yield 'tendances' => ['trending'];
    }

    public function testRepliesAndTheirAuthorsComeInOneQuery(): void
    {
        $post = $this->postBy($this->member());
        $comment = (new Comment())->setPost($post)->setUser($this->member())->setContent('Qui vient ?');
        $this->em->persist($comment);
        for ($i = 0; $i < self::POSTS; ++$i) {
            $this->em->persist((new Comment())->setPost($post)->setUser($this->member())->setContent('Moi')->setParent($comment));
        }
        $this->em->flush();

        self::assertLessThan(self::POSTS, $this->countQueries("/posts/{$post->getId()}/comments"));
        self::assertCount(self::POSTS, $this->json()[0]['replies']);
    }

    public function testTrendingPutsWhatPeopleReactToFirst(): void
    {
        $quiet = $this->postBy($this->member());
        $popular = $this->postBy($this->member());
        for ($i = 0; $i < 1000; ++$i) {
            $popular->incrementCommentsCount();
        }
        $this->em->flush();

        $this->send('GET', '/posts?sort=trending');
        $ids = array_column($this->json()['data'], 'id');

        self::assertSame($popular->getId(), $ids[0]);
        self::assertContains($quiet->getId(), $ids);
    }

    public function testFollowingShowsOnlyFollowedMembers(): void
    {
        $reader = $this->member();
        $followed = $this->postBy($this->member());
        $this->postBy($this->member());
        $this->em->persist((new Follow())->setFollower($reader)->setFollowed($followed->getUser()));
        $this->em->flush();
        $this->logIn($reader);

        self::assertSame(200, $this->send('GET', '/posts?sort=following'));
        self::assertSame([$followed->getId()], array_column($this->json()['data'], 'id'));
        self::assertSame(1, $this->json()['pagination']['total']);
        self::assertTrue($this->json()['data'][0]['user']['isFollowedByMe']);
    }

    private function countQueries(string $url): int
    {
        $queries = static::getContainer()->get('doctrine.debug_data_holder');
        self::assertInstanceOf(BacktraceDebugDataHolder::class, $queries);
        // Rien en mémoire, comme pour une vraie demande
        $this->em->clear();
        $queries->reset();

        self::assertSame(200, $this->send('GET', $url));

        return count($queries->getData()['default'] ?? []);
    }
}
