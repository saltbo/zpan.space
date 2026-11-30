---
title: "Movies and TV shows"
description: Browse scraped movies and TV shows with posters, open their details, and play them from the Movies and TV Shows pages.
---

The **Movies** and **TV Shows** pages in the left menu show the movies and shows in the current workspace as poster grids, wherever their files sit in the workspace. They are in every edition.

## Where the posters come from

A movie or show appears here once it is matched to a [TMDB](https://www.themoviedb.org/) title: either a downloader with media scraping turned on downloaded it, or an editor matched it by hand (see [Fixing a match](#fixing-a-match)). The downloader matches the download to TMDB, uploads it in a media-server layout, and records the movie or episode on the files it uploads. The administrator turns scraping on for each downloader; see [Downloaders](/docs/site-management/download-node-deploy/#media-scraping).

Files you upload yourself, through the web or WebDAV, do not appear on these pages on their own, even with a correct name and `.nfo` file. Match them by hand to add them.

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

## Fixing a match

When a downloader matched the wrong title, or a video you uploaded is missing, an editor of the workspace can set the match by hand. Viewers cannot.

1. Open the match from where the item shows: **Edit match** on a movie's sheet or a show's page, or **Match media** in the menu of a video or a folder in Files. A video is matched to a movie, a folder to a TV show.
2. Find the title on [themoviedb.org](https://www.themoviedb.org/) and paste its link, such as `https://www.themoviedb.org/movie/10378`, or just its number.
3. Enter the title, and optionally the year and overview.
4. Pick a poster and fanart from the images in the same folder. To use a new image, upload it to that folder first.
5. Select **Save match**.

The match replaces the earlier one, whoever made it, and a later download into the same show folder keeps it. ZPan does not contact TMDB and does not write `.nfo` or image files; a media library's `library.json` picks up the new TMDB id at its next scan.

When you match a show folder to a different series, its episodes stay in their seasons under the new series, without the old episode titles, overviews and stills.

**Clear match** in the same dialog removes the item from Movies or TV Shows, together with a show's episodes. Its files and images stay where they are.

## Moving and copying

The movie or episode information belongs to the file, not to its location. It stays when you rename, move, trash, or restore a file. Copying or moving a scraped folder into another space keeps it, so the movie or show appears on that space's pages too. Replacing a video's content clears its information.
