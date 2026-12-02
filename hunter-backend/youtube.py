import logging
import os
import re
from html import unescape
from typing import Annotated

import requests
from fastapi import HTTPException
from pydantic import BaseModel, StringConstraints

logger = logging.getLogger(__name__)
SEARCH_URL = 'https://www.googleapis.com/youtube/v3/search'
VIDEO_ID = re.compile(r'[A-Za-z0-9_-]{11}')
QUOTA_ERRORS = {'quotaExceeded', 'dailyLimitExceeded', 'rateLimitExceeded', 'userRateLimitExceeded'}


class MusicSearch(BaseModel):
    query: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150)]


class YouTubeVideo(BaseModel):
    id: str
    title: str
    channel: str
    thumbnail_url: str | None


def search_music(query: str) -> list[YouTubeVideo]:
    key = os.getenv('YOUTUBE_API_KEY', '').strip()
    if not key:
        raise HTTPException(503, 'YouTube search needs a Data API key on the HUNTER server.')

    try:
        response = requests.get(
            SEARCH_URL,
            headers={'X-Goog-Api-Key': key},
            params={
                'part': 'snippet', 'type': 'video', 'videoCategoryId': '10',
                'videoEmbeddable': 'true', 'videoSyndicated': 'true',
                'maxResults': 15, 'q': query, 'safeSearch': 'moderate',
            },
            timeout=10, allow_redirects=False,
        )
        data = response.json()
    except (requests.RequestException, ValueError):
        raise HTTPException(502, 'YouTube search is temporarily unavailable. Try again.') from None

    if not isinstance(data, dict):
        raise HTTPException(502, 'YouTube search is temporarily unavailable. Try again.')

    if response.status_code != 200:
        error = data.get('error', {})
        reasons = {item.get('reason') for item in error.get('errors', []) + error.get('details', [])}
        logger.warning('YouTube search failed with HTTP %s (%s)', response.status_code, error.get('status', 'unknown'))
        if response.status_code == 429 or error.get('status') == 'RESOURCE_EXHAUSTED' or reasons & QUOTA_ERRORS:
            raise HTTPException(429, 'The YouTube search limit has been reached. Try again later.')
        if response.status_code in {400, 401, 403}:
            raise HTTPException(503, 'YouTube rejected the request. Check the server key and YouTube Data API v3 access.')
        raise HTTPException(502, 'YouTube search is temporarily unavailable. Try again.')

    videos = []
    seen = set()
    for item in data.get('items', []):
        video_id = item.get('id', {}).get('videoId', '')
        snippet = item.get('snippet', {})
        if not VIDEO_ID.fullmatch(video_id) or video_id in seen or not snippet.get('title'):
            continue
        thumbnails = snippet.get('thumbnails', {})
        thumbnail = thumbnails.get('medium') or thumbnails.get('default') or {}
        videos.append(YouTubeVideo(id=video_id, title=unescape(snippet['title']),
                                  channel=unescape(snippet.get('channelTitle', '')),
                                  thumbnail_url=thumbnail.get('url')))
        seen.add(video_id)
    return videos
