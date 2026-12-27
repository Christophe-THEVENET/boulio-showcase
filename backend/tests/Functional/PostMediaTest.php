<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use Symfony\Component\HttpFoundation\File\UploadedFile;

final class PostMediaTest extends ApiTestCase
{
    private const string STORAGE = __DIR__ . '/../../public/storage/';

    private int $postId;

    protected function setUp(): void
    {
        parent::setUp();

        $author = $this->member();
        $this->postId = $this->postBy($author)->getId();
        $this->logIn($author);
    }

    public function testAnImageIsConvertedMeasuredAndRemovedWithItsPost(): void
    {
        self::assertSame(201, $this->upload("/posts/{$this->postId}/media", [$this->photo(), $this->photo()]));
        [$first, $second] = $this->json();
        self::assertSame(['image/webp', 100, 100], [$first['mimeType'], $first['width'], $first['height']]);
        self::assertSame([0, 1], [$first['position'], $second['position']]);
        self::assertFileExists(self::STORAGE . $first['filename']);

        self::assertSame(204, $this->send('DELETE', "/posts/{$this->postId}/media/{$first['id']}"));
        self::assertFileDoesNotExist(self::STORAGE . $first['filename']);

        $this->em->clear();
        self::assertSame(204, $this->send('DELETE', "/posts/{$this->postId}"));
        self::assertFileDoesNotExist(self::STORAGE . $second['filename']);
    }

    /** Compté fichier par fichier, le quota ne voyait que les médias déjà en base : six passaient d'un coup. */
    public function testTheQuotaCountsTheWholeBatch(): void
    {
        self::assertSame(422, $this->upload("/posts/{$this->postId}/media", array_map($this->photo(...), range(1, 6))));
        self::assertSame('Maximum 5 images par post.', $this->json()['detail']);
    }

    /** Son nom et le type annoncé par le navigateur disent « image » : seul le contenu est cru. */
    public function testAScriptDisguisedAsAnImageIsRefused(): void
    {
        $script = new UploadedFile(__FILE__, 'photo.jpg', 'image/jpeg', test: true);

        self::assertSame(422, $this->upload("/posts/{$this->postId}/media", [$script]));
    }

    private function photo(): UploadedFile
    {
        return new UploadedFile(__DIR__ . '/../Fixtures/photo.jpg', 'photo.jpg', 'image/jpeg', test: true);
    }
}
