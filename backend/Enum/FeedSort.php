<?php

declare(strict_types=1);

namespace App\Enum;

/** Les façons de lire le fil. À chacune sa stratégie, dans `Service/Feed`. */
enum FeedSort: string
{
    case Chrono = 'chrono';
    case Trending = 'trending';
    case Following = 'following';
}
