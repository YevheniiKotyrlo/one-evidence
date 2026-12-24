# onejs/one#1598: a border's clip as its box scrolls

[`pair.png`](pair.png) is one page of a One app on a Galaxy S23 (Android 14), built for release from `main` at 7743ec1 on the left and from the pull request on the right, both Android hosts from source.

[`page`](page) is that page: two bordered boxes of 300 rows, too tall for One to draw into a texture, that it scrolls 3,000 px down as it opens.
