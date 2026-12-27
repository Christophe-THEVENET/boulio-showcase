<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use PHPUnit\Framework\Attributes\DataProvider;

/** Qui a le droit de quoi : rien pour un visiteur, sinon lire ; à chacun ses publications. */
final class PostAccessTest extends ApiTestCase
{
    #[DataProvider('memberActions')]
    public function testAVisitorIsAskedToLogIn(string $method, string $path): void
    {
        $post = $this->postBy($this->member());

        self::assertSame(401, $this->send($method, sprintf($path, $post->getId())));
        self::assertResponseHeaderSame('Content-Type', 'application/problem+json');
        self::assertSame(401, $this->json()['status']);
    }

    /** @return iterable<string, array{string, string}> */
    public static function memberActions(): iterable
    {
        yield 'publier' => ['POST', '/posts'];
        yield 'modifier' => ['PATCH', '/posts/%d'];
        yield 'supprimer' => ['DELETE', '/posts/%d'];
        yield 'aimer' => ['POST', '/posts/%d/like'];
        yield 'ne plus aimer' => ['DELETE', '/posts/%d/like'];
        yield 'repartager' => ['POST', '/posts/%d/repost'];
        yield 'annuler un repartage' => ['DELETE', '/posts/%d/repost'];
        yield 'joindre un fichier' => ['POST', '/posts/%d/media'];
        yield 'retirer un fichier' => ['DELETE', '/posts/%d/media/1'];
        yield 'commenter' => ['POST', '/posts/%d/comments'];
        yield 'répondre' => ['POST', '/posts/%d/comments/1/replies'];
        yield 'voir ses abonnements' => ['GET', '/posts?sort=following'];
    }

    public function testAVisitorReadsAPost(): void
    {
        $post = $this->postBy($this->member());

        self::assertSame(200, $this->send('GET', '/posts/' . $post->getId()));
        self::assertSame('Concours dimanche', $this->json()['content']);
    }

    #[DataProvider('authorActions')]
    public function testAnotherMemberCannotTouchAPost(string $method, string $path): void
    {
        $post = $this->postBy($this->member());
        $this->logIn($this->member());

        self::assertSame(403, $this->send($method, sprintf($path, $post->getId()), ['content' => 'Piraté']));
        self::assertSame('Concours dimanche', $post->getContent());
    }

    /** @return iterable<string, array{string, string}> */
    public static function authorActions(): iterable
    {
        yield 'modifier' => ['PATCH', '/posts/%d'];
        yield 'supprimer' => ['DELETE', '/posts/%d'];
        yield 'joindre un fichier' => ['POST', '/posts/%d/media'];
        yield 'retirer un fichier' => ['DELETE', '/posts/%d/media/1'];
    }
}
