<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\BannedWord;
use App\Entity\Block;
use App\Service\ModerationService;

/** Une publication, de sa création à sa suppression, et ce que les autres membres en font. */
final class PostLifecycleTest extends ApiTestCase
{
    private const string VIDEO = 'https://youtu.be/dQw4w9WgXcQ';

    public function testAPostIsPublishedAnnouncedEditedThenDeleted(): void
    {
        $this->logIn($this->member());

        self::assertSame(201, $this->send('POST', '/posts', ['content' => 'Bonjour', 'videoUrl' => self::VIDEO]));
        self::assertContains('feed/new-post', $this->announced);
        self::assertFalse($this->json()['isEdited']);
        $id = $this->json()['id'];

        self::assertSame(200, $this->send('PATCH', "/posts/$id", ['content' => 'Bonsoir']));
        self::assertTrue($this->json()['isEdited']);
        self::assertSame(self::VIDEO, $this->json()['videoUrl'], 'un champ absent ne change rien');

        self::assertSame(200, $this->send('PATCH', "/posts/$id", ['content' => 'Bonsoir', 'videoUrl' => null]));
        self::assertNull($this->json()['videoUrl'], 'un null explicite retire la vidéo');

        self::assertSame(204, $this->send('DELETE', "/posts/$id"));
        self::assertSame(404, $this->send('GET', "/posts/$id"));
    }

    public function testAnInvalidPostIsRefusedFieldByField(): void
    {
        $this->logIn($this->member());

        self::assertSame(422, $this->send('POST', '/posts', ['content' => ['pas du texte'], 'videoUrl' => 'https://exemple.fr']));
        self::assertResponseHeaderSame('Content-Type', 'application/problem+json');
        self::assertSame(['content', 'videoUrl'], array_column($this->json()['violations'], 'propertyPath'));
    }

    public function testAReactionCanBeReplayedWithoutCountingTwice(): void
    {
        $user = $this->member();
        $id = $this->postBy($user)->getId();
        $this->logIn($user);

        foreach (['like' => ['likesCount', 'isLiked'], 'repost' => ['repostsCount', 'isReposted']] as $action => [$counter, $flag]) {
            $this->send('POST', "/posts/$id/$action");
            self::assertSame(200, $this->send('POST', "/posts/$id/$action"));
            self::assertSame([1, true], [$this->json()[$counter], $this->json()[$flag]]);

            $this->send('DELETE', "/posts/$id/$action");
            self::assertSame(200, $this->send('DELETE', "/posts/$id/$action"));
            self::assertSame([0, false], [$this->json()[$counter], $this->json()[$flag]]);
        }
    }

    public function testACommentReceivesAReply(): void
    {
        $user = $this->member();
        $id = $this->postBy($user)->getId();
        $this->logIn($user);

        self::assertSame(201, $this->send('POST', "/posts/$id/comments", ['content' => 'J\'y serai']));
        $commentId = $this->json()['id'];
        self::assertSame(201, $this->send('POST', "/posts/$id/comments/$commentId/replies", ['content' => 'Moi aussi']));

        $this->em->clear();
        self::assertSame(200, $this->send('GET', "/posts/$id/comments"));
        self::assertSame('Moi aussi', $this->json()[0]['replies'][0]['content']);
        self::assertSame($user->getPseudo(), $this->json()[0]['user']['pseudo']);
    }

    public function testABlockedMemberCannotReactNorSeeThePostInTheFeed(): void
    {
        $author = $this->member();
        $blocked = $this->member();
        $id = $this->postBy($author)->getId();
        $this->em->persist((new Block())->setBlocker($author)->setBlocked($blocked));
        $this->em->flush();
        $this->logIn($blocked);

        self::assertSame(403, $this->send('POST', "/posts/$id/like"));
        self::assertSame(403, $this->send('POST', "/posts/$id/repost"));
        foreach (['chrono', 'trending'] as $sort) {
            self::assertSame(200, $this->send('GET', "/posts?sort=$sort"));
            self::assertNotContains($id, array_column($this->json()['data'], 'id'));
        }
    }

    public function testABannedWordIsRefused(): void
    {
        $user = $this->member();
        $this->em->persist((new BannedWord())->setWord('Tricheur')->setCreatedBy($user));
        $this->em->flush();
        static::getContainer()->get(ModerationService::class)->reloadBannedWords();
        $this->logIn($user);

        self::assertSame(422, $this->send('POST', '/posts', ['content' => 'Quel TRICHEUR !']));
    }
}
