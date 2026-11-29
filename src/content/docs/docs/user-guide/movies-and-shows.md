---
title: "Movies and TV shows"
description: Browse scraped movies and TV shows with posters, open their details, and play them from the Movies and TV Shows pages.
---

The **Movies** and **TV Shows** pages in the left menu show the movies and shows in the current workspace as poster grids, wherever their files sit in the workspace. They are in every edition.

## Where the posters come from

A movie or show appears here only after a downloader with media scraping turned on has downloaded it. The downloader matches the download to [TMDB](https://www.themoviedb.org/), uploads it in a media-server layout, and records the movie or episode on the files it uploads. The administrator turns scraping on for each downloader; see [Downloaders](/docs/site-management/download-node-deploy/#media-scraping).

Files you upload yourself, through the web or WebDAV, do not appear on these pages, even with a correct name and `.nfo` file. Only a downloader writes the metadata these pages read.

A scraped download is uploaded under the folder the task targets:

```text
Big Buck Bunny (2008)/
  Big Buck Bunny.mkv
  Big Buck Bunny.nfo
  Big Buck Bunny-poster.jpg
  Big Buck Bunny-fanart.jpg

Show Name (2019)/
  tvshow.nfo  poster.jpg  fanart.jpg  season01-poster.jpg
  Season 01/
    Show.Name.S01E01.mkv
    Show.Name.S01E01.nfo
    Show.Name.S01E01-thumb.jpg
```

Video files keep their original names. A later version of the same movie, or a later season or episode of the same show, joins the existing folder. Specials go to `Season 00`. These `.nfo` and image files follow the Kodi and Jellyfin conventions, so media servers that read the drive over WebDAV can use them too. A download that cannot be matched is uploaded exactly as it would be without scraping.

## Movies

Movies are listed newest first. Search by title or original title; the search covers the whole workspace and is kept in the page address.

Select a movie to open its sheet with the backdrop, title, year, genres, runtime, and overview. **Play** opens the video. The sheet's address can be shared with other members of the workspace and opens that movie directly.

## TV shows

Shows are listed newest first and can be searched the same way. Open a show to see its seasons, with specials first, and each episode's still, number, title, and overview. Select an episode to play it.

## Moving and copying

The movie or episode information belongs to the file, not to its location. It stays when you rename, move, trash, or restore a file. Copying or moving a scraped folder into another space keeps it, so the movie or show appears on that space's pages too. Replacing a video's content clears its information.
