// guide/bodies.js: the figure kit. One look for every drawn body, ray, orbit and label in the lab guides.
// Twin: tools/guide/bodies.py draws the same things for the static figures, with the same names, options and results
// (it reads the DATA block below, so the outlines live in one place). The rules for using it: tools/guide/FIGURES.md.
//
//   import { kit } from './bodies.js';
//   const k = kit();                 // one per figure instance (ids for gradients, clips and filters stay unique on the page)
//   k.reset();                       // at the start of every render of an interactive (the ids repeat, the old DOM is replaced)
//   svg += k.earth(x, y, r, { lat: 90, sun: 180 }) + k.moon(mx, my, 9, { sun: 180, lit: 0.5 }) + k.label(x, y + 30, 'Earth');
//
// Angles are degrees, math convention on the screen: 0 = right, 90 = up (the SVG y axis points down; the kit handles that).
// Sizes are in SVG user units (in the guides' 760-wide viewBoxes about a pixel on a laptop). Every function returns SVG markup.
// Colours: themed lines and text use the site's CSS variables with a fixed fallback (attribute + style), so a figure reads in
// the light and the dark theme, printed, and saved on its own. Bodies keep their own natural colours in both themes.

/*KIT-DATA-BEGIN*/
const DATA = {
"note": "Hand-authored approximate outlines (longitude, latitude in degrees; east and north positive). Not from any map dataset. k = rank: 1 shown from 7 units radius, 2 from 18, 3 from 40.",
"land": [
{"n": "North America", "k": 1, "p": [-168,65.6, -164,67, -166,68.8, -157,71.2, -148,70.3, -141,69.7, -130,70, -122,69.5, -114,68.5, -108,68, -98,67.8, -95,68.3, -89,68.8, -85,69.8, -82,67, -86,65.5, -88,64, -92.5,62.3, -94.5,60, -93,58.8, -92.5,57, -88,56, -82.3,55.1, -82,52.5, -79,51.5, -79,55, -77,58, -78,60.5, -77.5,62.5, -73,62.1, -70,61, -69.5,59, -65.5,59.5, -64.3,60.3, -62,57.5, -60.5,55.5, -57,53.5, -56,51.5, -60,50.2, -64.5,50.2, -66.5,49.2, -64.5,48.5, -64.8,47, -61,45.6, -63.5,44.6, -66,44, -70,43.5, -70.5,41.8, -74,40.5, -75.5,38.5, -76,37, -75.5,35.3, -78,33.8, -81,31.5, -80.6,28.5, -80.2,26.5, -80.4,25.2, -81.8,26.5, -82.8,28.5, -84,30, -87,30.4, -89.5,30, -90.5,29.2, -94,29.6, -97.3,27.5, -97.5,25, -97.8,22, -96.5,19.5, -94.5,18.2, -91.5,18.5, -90.5,21, -87,21.5, -87.5,18, -88.5,16, -84,15.8, -83.3,14, -83.7,11, -81.5,9, -79.5,9.5, -77.4,8.3, -78,7.2, -80.5,7.4, -83,8.2, -85.7,10, -87.5,13, -91.5,14, -94,16, -96.5,15.7, -101,17.2, -105.5,20, -105.3,21.8, -106,23.5, -109,25.5, -112,29, -114.8,31.8, -113,28.5, -110.3,24.2, -109.9,22.9, -112,24.8, -114,27.5, -115.8,30, -117.1,32.6, -118.5,34, -120.6,34.6, -122.5,37.5, -124.2,40.4, -124.5,43, -124,46.3, -124.7,48.4, -123,49, -127.5,50.8, -130,54.5, -133,57.5, -136.5,58.5, -140,59.7, -145,60.3, -148,60, -151.5,59.2, -154,57.5, -158,56.5, -162.5,55, -164.8,54.4, -161,56, -157.5,58.5, -162,58.6, -164.5,60.5, -165.5,62.3, -164.5,63.2, -161,64.5, -166,64.7]},
{"n": "South America", "k": 1, "p": [-77.4,8.5, -75.5,10.5, -72,12, -71,11, -68,10.5, -64,10.6, -61.5,10.3, -60,8.5, -57,6, -53.5,5.5, -51,4, -50,1.8, -50,0, -48,-1, -44.5,-2.3, -40,-2.8, -37,-4.8, -35.2,-5.5, -34.8,-7.5, -35.5,-9.5, -37.5,-12, -39,-14, -39,-17.5, -40,-20, -41,-22, -44,-23, -48,-25.5, -48.6,-28, -50.5,-31, -52.5,-33.5, -54,-34.8, -56,-34.9, -58.5,-34.5, -57,-36.5, -57.5,-38, -62,-39, -62.3,-40.6, -65,-41, -64,-42.5, -65.5,-45, -67.5,-46.5, -66,-48, -68.5,-50.5, -68.5,-52.4, -66,-55, -68.5,-55.6, -71.5,-54, -74.5,-52, -75.5,-48, -74,-44, -73.5,-41, -73.5,-37, -71.5,-33, -71.4,-29, -70.4,-24, -70.2,-19, -71.5,-17.5, -75,-15.5, -76.4,-13.5, -78,-10, -79.8,-7, -81.2,-5.5, -80.3,-3.5, -80.9,-1.5, -80,0.8, -79,1.8, -77.6,4, -77.3,6.5]},
{"n": "Africa", "k": 1, "p": [-5.9,35.8, -1,35.2, 3,36.8, 10,37.2, 11,35, 10.5,33.5, 15,32.3, 19.5,30.4, 20.2,32.3, 23,32.6, 25,31.6, 29,30.9, 32.3,31.3, 34.2,31.3, 34.9,29.5, 34.3,28, 33.6,28.3, 32.6,29.9, 34.6,26, 37.2,21, 38.6,18, 39.8,15.5, 41.5,13.6, 43.3,12.5, 44.5,10.4, 51.2,11.8, 51,10.4, 49,6, 46,2, 42.5,-1, 40.2,-3, 39,-6, 39.5,-8.5, 40.5,-11, 40.4,-15, 37,-17.5, 35,-20, 35.5,-24, 32.8,-26.5, 32.5,-29, 30,-31.3, 27.5,-33.5, 25.6,-34, 22,-34.2, 20,-34.8, 18.4,-34.1, 18,-32, 17,-29, 15.2,-27, 14.5,-23, 13.2,-20, 11.8,-17, 12.3,-13.5, 13.6,-11, 13,-8.5, 12.2,-6, 11.8,-4, 9.3,-1, 9.6,1, 9.6,3.5, 8.5,4.5, 6,4.3, 4.5,6.3, 1.5,6.1, -2,4.8, -4.5,5.2, -7.5,4.4, -9.5,5.6, -11.5,7, -13.2,8.5, -15,10.8, -16.8,12.5, -17.5,14.7, -16.3,17.5, -16.2,20, -17,21, -15.5,23.8, -14.5,25.8, -13,27.6, -10,29, -9.8,31.5, -8.5,33.3, -6.8,34.1]},
{"n": "Eurasia", "k": 1, "p": [-5.6,36, -6.4,36.8, -8.9,37, -8.8,40, -8.9,42.8, -8,43.7, -4,43.4, -1.5,43.4, -1.3,45.5, -1.2,46.5, -2.5,47.3, -4.6,48.4, -1.5,48.7, -1.4,49.7, 0.2,49.7, 1.6,50.9, 3.5,51.4, 4.5,52.5, 5.2,53.4, 8.5,53.6, 8.6,55.5, 8.2,57, 10.5,57.7, 10.3,56.3, 10.5,55, 12.5,54.4, 14.2,53.9, 18.5,54.7, 21.2,55.2, 21,57, 23.5,57.3, 24.4,58.4, 28,59.5, 29.8,60, 26,60.4, 22.8,59.9, 21.4,60.7, 21.5,62.5, 25.5,65, 22.5,65.8, 21,64.5, 17.8,62.5, 17.5,60.7, 19,59.8, 18,59, 16.5,57, 14.3,55.5, 12.8,55.6, 11.3,58.2, 10.6,59, 8,58, 5.6,58.9, 5,60.6, 5.3,62.3, 8,63.5, 11,64.8, 13,67, 15,68.4, 18.5,69.7, 23,70.6, 28,71, 31,70, 33,69.4, 36,69.1, 41,67.4, 40,66.2, 37.7,64.7, 40.5,64.5, 44,66, 44,68.4, 46,68, 53.5,68.4, 58,68.9, 60.5,69.8, 66.8,69.5, 68.5,72.5, 73,72.8, 75,72.3, 80,72.4, 84,73.6, 87,75, 96,76.2, 104,77.7, 107,76.6, 113,76, 113.5,73.6, 120,73, 127,73.5, 130.5,71, 137,71.5, 141,72.6, 150,71.5, 158,70.9, 161,69.6, 170,70, 176,69.8, 180,68.9, 185,67.5, 190,66, 188.5,65, 186,64.4, 182,65, 178.5,64.5, 178,62.5, 173,61, 170,60, 164,59.9, 163,58, 162.5,56, 160,53.5, 156.7,51, 156,53, 155.5,56, 156.7,57.6, 160,60.5, 160,61.5, 155,59.3, 151,59.5, 146,59.3, 142,59, 140.5,57.5, 137,54.5, 140.5,53.3, 141.4,52, 140.5,48.5, 138,46, 135.5,43.5, 133,42.8, 131,42.6, 129.7,41, 129.4,40, 127.5,39.5, 128.4,38.6, 129.4,36.8, 129.3,35.2, 127.5,34.6, 126.3,34.6, 126.5,36.5, 126.1,37.7, 125,37.8, 124.7,39.6, 122,40.4, 121.3,39, 121.7,40.9, 119.5,39.8, 118,39.2, 117.7,38.2, 119,37.2, 120.8,37.8, 122.5,37.3, 120.3,36, 119.2,35, 120.5,33.5, 121.9,31.7, 121.9,30.5, 122,29.8, 121.4,28.3, 120,26.5, 119.3,25.3, 117,23.6, 114.3,22.3, 111,21.5, 110.2,20.3, 109.8,21.5, 108,21.5, 106.6,20.2, 105.7,19, 106.6,17.5, 108.8,15.4, 109.3,12, 108,10.8, 106,9.6, 104.8,8.6, 105.1,10.4, 103.5,10.6, 102.3,12.2, 100.9,12.7, 100,13.5, 99.2,10.4, 100.3,8.3, 101.3,6.9, 102.3,6.1, 103.4,4.5, 103.5,2.5, 104.3,1.4, 103.4,1.3, 101.3,2.8, 100.3,5.4, 98.3,8, 98.2,9.8, 98.6,12.5, 97.6,16.5, 96.4,16.8, 94.3,16, 94.2,18.8, 92.4,20.7, 91.8,22.4, 90.6,22.4, 89,21.8, 86.9,21, 86.5,20, 84.8,19.2, 82.3,16.6, 80.2,15.1, 80.3,13, 79.8,10.3, 78.2,8.9, 77.5,8.1, 76.5,8.9, 75.6,11.5, 74.6,13.9, 73.4,16, 72.8,19.2, 72.8,21, 72.6,21.4, 70.4,21, 68.9,22.6, 67.4,23.9, 66.4,25.4, 62,25.2, 57.3,25.8, 56.4,27.1, 54,26.7, 51.5,27.9, 50.1,30.1, 48.5,30.1, 48,29.5, 48.5,28, 49.5,26.8, 50.3,25.5, 51,24.6, 51.6,24.2, 54,24.1, 56,25.8, 56.3,26.3, 56.4,24.7, 57.8,23.6, 59.8,22.4, 58.5,20.5, 57.7,19, 55.5,17.5, 52.2,15.6, 49.5,14.6, 45,13, 43.5,12.7, 42.8,15.5, 42.6,16.8, 41.2,19, 39.2,21.5, 38.5,23.6, 37.2,25, 35.2,28, 34.9,29.5, 34.2,31.3, 34.5,31.6, 35.1,33, 35.9,34.8, 36,36.4, 35,36.8, 32.6,36.1, 30.5,36.3, 28.2,36.8, 27.3,37.4, 26.3,39.4, 26.2,40.4, 26,40.8, 23.8,40.7, 22.7,40.5, 23.5,39, 23.2,38, 22.9,36.5, 21.7,36.8, 21.1,38.3, 20.2,39.6, 19.4,41.5, 18.5,42.5, 16,43.5, 13.7,45.1, 13.6,45.8, 12.3,45.3, 12.6,44, 13.6,43.5, 14.7,42.1, 16.2,41.4, 18.5,40.2, 17.2,39.6, 16.6,38.4, 15.6,38, 15.8,39.6, 15,40.2, 13.8,41.2, 12.2,41.8, 10.5,42.9, 10.1,44, 8.8,44.4, 7.6,43.8, 6,43.1, 4.5,43.4, 3.1,43, 3.2,41.9, 0.9,41, 0,39.9, -0.3,38.4, -0.8,37.6, -2.1,36.7, -4.4,36.7]},
{"n": "Australia", "k": 1, "p": [114,-21.8, 115.5,-20.7, 119,-20, 121,-19.5, 122.3,-17.5, 123.5,-16.5, 125,-15, 127,-13.9, 129.5,-14.9, 130.2,-13, 131.5,-11.4, 133,-11.5, 135,-12.2, 136.8,-12.2, 135.9,-13.5, 135.5,-15, 137.8,-16.5, 140,-17.6, 141.5,-15.5, 141.6,-12.6, 142.5,-10.7, 143.5,-14, 145.3,-15, 146,-18.5, 148.8,-20.5, 150.6,-22.6, 153.2,-25.5, 153.6,-28.5, 152.8,-32, 151.2,-34, 150,-37.5, 147.9,-37.9, 146.3,-39.1, 144.9,-37.9, 143.5,-38.8, 140.6,-38, 139.6,-37.4, 138.5,-35.3, 137.8,-33, 136,-34.8, 135.1,-34.5, 134,-32.6, 131.2,-31.5, 126,-32.3, 124,-33.6, 120,-33.9, 117.8,-35.1, 115.1,-34.3, 115.7,-32.6, 115,-29.5, 113.7,-26.6, 113.4,-24.5, 113.8,-22.6]},
{"n": "Antarctica", "k": 1, "c": "ice", "p": [-180,-78, -165,-78, -150,-77, -135,-74.5, -120,-74, -105,-74.5, -90,-73, -80,-73, -75,-71, -68,-68, -64,-65, -57,-63.3, -58,-64.3, -61,-66, -62,-69, -61,-73, -60,-75.5, -55,-77.5, -45,-78, -35,-77.5, -28,-75.5, -20,-73.5, -10,-71, 0,-70, 15,-70, 30,-69.5, 45,-68, 60,-67, 75,-69.5, 85,-66.5, 100,-66, 115,-66.5, 130,-66.3, 145,-67, 160,-70, 168,-71.5, 170,-73, 165,-77, 170,-78]},
{"n": "Greenland", "k": 1, "c": "ice", "p": [-73,78.3, -66,79.5, -62,81.6, -45,82.6, -30,83.5, -20,82, -12,81.4, -18,77.5, -19,74.5, -22,72, -22,70.3, -26,68.5, -32,68, -36,65.8, -40,65, -42,62.5, -44,60, -48,61, -50.5,63.5, -52,66, -54,68.5, -51.5,70, -55,71.5, -58,75.5, -66,76.2, -71,77.3]},
{"n": "Madagascar", "k": 2, "p": [49.3,-12, 50.4,-15.5, 49.5,-17.5, 48.2,-21.5, 47.1,-24.9, 45.2,-25.5, 43.8,-23.5, 43.3,-21.5, 44.4,-19, 44,-17, 46.5,-15.8, 48,-13.5]},
{"n": "Great Britain", "k": 2, "p": [-5.7,50, -3.5,50.3, 1.4,51.2, 1.7,52.7, 0.3,53.4, -0.2,54.2, -1.6,55.6, -2,57.6, -3.5,58.6, -5,58.6, -6.2,57.5, -5.6,56.3, -4.9,55, -3,54.8, -3.2,53.5, -4.6,53.2, -4.2,52.2, -5.2,51.7, -3.4,51.4, -4.6,51]},
{"n": "Ireland", "k": 3, "p": [-6,52.2, -6.2,54, -5.5,54.5, -6.2,55.3, -8.2,55.2, -10,54.2, -10.2,51.6, -8.3,51.6]},
{"n": "Iceland", "k": 3, "p": [-24,65.5, -22,66.4, -16,66.5, -14,65.4, -15,64.3, -19,63.4, -22.5,63.8]},
{"n": "Baffin Island", "k": 2, "p": [-80,73.7, -72,72, -68,70.5, -63,67, -62,66.5, -64.5,63, -68,62.3, -74,64.5, -78,64.3, -74,66, -73,68, -78,70.5, -89,71, -85,73.5]},
{"n": "Ellesmere Island", "k": 2, "p": [-90,76.5, -80,76.2, -75,79, -63,82, -70,83, -90,81.5, -95,79]},
{"n": "Victoria Island", "k": 3, "p": [-118,72, -105,73, -101,70, -110,68.8, -118,69.5]},
{"n": "Banks Island", "k": 3, "p": [-125,72, -120,74.5, -116,73, -121,71.5]},
{"n": "Newfoundland", "k": 3, "p": [-59.3,47.6, -56,49.6, -55.6,51.6, -53,49.4, -52.7,47.5, -53.6,46.6, -56,47.6]},
{"n": "Cuba", "k": 3, "p": [-84.9,21.9, -82,22.7, -80,23.1, -77.3,21.7, -74.2,20.2, -77.6,19.9, -78.6,21.5, -81.5,21.9, -83.2,22]},
{"n": "Hispaniola", "k": 3, "p": [-74.4,18.4, -72.8,19.9, -70,19.7, -68.3,18.6, -71,18.2, -73,18.1]},
{"n": "Sri Lanka", "k": 3, "p": [79.9,9.8, 81.4,8.5, 81.8,7, 80.6,5.9, 79.8,6.5, 79.7,8.2]},
{"n": "Sumatra", "k": 2, "p": [95.3,5.6, 97.5,5.2, 100.4,2, 103.8,-1, 106,-3, 105.8,-5.8, 104.5,-5.9, 102.3,-4, 100.4,-1, 98.8,1.6, 96.5,3.7]},
{"n": "Java", "k": 3, "p": [105.2,-6.8, 106,-5.9, 108.3,-6.3, 111,-6.4, 112.6,-6.9, 114.5,-7.7, 114.4,-8.7, 111,-8.2, 108,-7.8, 106.5,-7.4]},
{"n": "Borneo", "k": 2, "p": [109,1.5, 109.6,-1, 110.2,-2.9, 111.7,-3, 114.5,-3.8, 116.3,-3.5, 116.6,-1.5, 117.6,0.8, 118.8,1, 117.8,2.5, 119,5, 117.2,6.9, 116,6, 115.4,5, 113.5,3.2, 111.2,2.5, 109.6,1.9]},
{"n": "Sulawesi", "k": 3, "p": [119.4,-5.5, 120.5,-5.6, 120.9,-3, 122,-4.8, 123.2,-4.3, 121.5,-1.9, 123,-0.9, 121.2,-0.9, 120.6,0.5, 124.9,1.6, 123.2,0.4, 120.2,0.3, 119.5,-0.9, 118.9,-3]},
{"n": "New Guinea", "k": 2, "p": [131,-1.4, 134,-0.9, 135.2,-3.3, 137.8,-1.5, 141,-2.6, 145.8,-5, 147.5,-6.2, 147.7,-8, 150,-10.3, 147.2,-10.2, 144,-7.8, 141,-9.2, 139,-8, 138,-5.4, 135,-4.4, 132.6,-4, 132,-2.9]},
{"n": "Luzon", "k": 3, "p": [120.6,18.5, 122.2,18.5, 122.4,16.5, 121.6,15, 124,13.5, 123.8,12.5, 121.8,13.8, 120.6,14.4, 119.8,16.3]},
{"n": "Mindanao", "k": 3, "p": [122,7, 125.5,6, 126.5,7.3, 125.4,9.8, 123.6,8.6, 122.2,8]},
{"n": "Taiwan", "k": 3, "p": [120.1,23, 121.9,25, 121.5,22.4, 120.7,21.9]},
{"n": "Honshu", "k": 2, "p": [130.9,34, 132.5,35.5, 135.5,35.6, 137,37, 139,38, 140,40.5, 140.4,41.5, 141.5,40.5, 142,39, 141,37.5, 140.8,35.7, 139.9,35.1, 138.8,34.6, 136.9,34.3, 135.1,33.6, 133.5,34.2, 131.9,33.9]},
{"n": "Kyushu", "k": 3, "p": [129.8,33.4, 131,33.9, 131.9,32.8, 131.3,31.4, 130.2,31.2, 129.7,32.7]},
{"n": "Hokkaido", "k": 3, "p": [140,41.5, 141.2,41.8, 143.2,42, 145.6,43.3, 144.4,44.2, 141.8,45.4, 141.3,43.3, 140.3,42.9]},
{"n": "Sakhalin", "k": 3, "p": [142,46, 143.5,46.8, 143,49, 144.7,49, 143.2,51.5, 143,54.3, 142.5,53.6, 141.7,51.8, 142,49, 141.9,47]},
{"n": "Sicily", "k": 3, "p": [12.4,38.1, 15.6,38.3, 15.1,36.7, 12.4,37.6]},
{"n": "Sardinia and Corsica", "k": 3, "p": [8.4,39, 9.6,39.2, 9.8,40.9, 9.5,43, 8.6,42.4, 8.1,40.6]},
{"n": "Novaya Zemlya", "k": 3, "p": [52,71.5, 57,70.6, 61.3,73.5, 69,76.7, 67,77, 58,75.5, 54,73.3]},
{"n": "Svalbard", "k": 3, "p": [11,78.5, 17,76.6, 22,77.5, 27,79.9, 20,80.5, 12,79.8]},
{"n": "Tasmania", "k": 3, "p": [144.7,-40.7, 148.3,-40.9, 148.2,-42.2, 146.9,-43.6, 145.3,-42.3]},
{"n": "New Zealand North Island", "k": 2, "p": [172.7,-34.4, 174.6,-36, 175.9,-37.5, 178.5,-37.7, 177,-39.3, 176.8,-40.2, 175.2,-41.6, 174.6,-41.2, 175,-39.8, 173.8,-39.2, 174.6,-38, 174.4,-36.5]},
{"n": "New Zealand South Island", "k": 2, "p": [172.7,-40.5, 174.3,-41.7, 173.4,-43, 172.7,-43.8, 171.2,-44.5, 169.3,-46.6, 166.5,-46, 167,-45, 168.4,-44, 171.2,-41.7]}
],
"water": [
{"n": "Black Sea", "p": [27.8,42.3, 28.8,44, 30.4,46.6, 31.8,46.6, 33.3,46.1, 32.5,45.3, 33.6,44.4, 35.5,45.2, 37.8,46.7, 36.6,45.3, 38.4,44.4, 40,43.4, 41.7,41.6, 40,41, 37,41.2, 35,42, 33,42, 31,41.2, 29.1,41.2, 28,41.8]},
{"n": "Caspian Sea", "p": [46.9,44.8, 47.5,45.6, 49.2,46.4, 51.2,47, 53.1,46.8, 53.1,45.3, 51.3,44.5, 50.8,44.5, 52.7,42.6, 53,41.2, 52.8,40, 53.9,39.3, 53.9,37.4, 51.5,36.8, 50,37.4, 49,38.4, 49.4,40.2, 50.2,40.5, 49.5,40.9, 48.6,41.8, 47.5,43, 47.5,44.2]}
],
"desert": [
{"n": "Sahara", "p": [-16,19, -13,25, -8,29.5, 0,31, 10,31.5, 20,29, 30,28, 33,22, 33,16, 25,15.5, 15,15, 5,15.5, -5,15.5, -13,16]},
{"n": "Arabia", "p": [36,29, 44,30, 48,27, 55,21, 52,17.5, 45,16.5, 40,21]},
{"n": "Iran and Thar", "p": [52,33, 60,34, 66,30, 72,28, 72,25, 64,26, 56,27]},
{"n": "Central Asia", "p": [54,45, 64,45, 75,43, 90,44, 105,45, 112,42, 100,38, 88,37, 76,37, 64,38, 56,39]},
{"n": "Kalahari and Namib", "p": [13,-17, 21,-18, 26,-22, 24,-28, 18,-30, 15,-25]},
{"n": "Australia", "p": [116,-21, 128,-18.5, 139,-21, 141,-28, 134,-31, 124,-29.5, 116,-27]},
{"n": "North American west", "p": [-118,42, -110,41, -104,33, -108,27, -112,30, -116,34]},
{"n": "Atacama and Patagonia", "p": [-71,-17, -69,-17, -68.5,-28, -66,-38, -66,-46, -69,-50, -71,-44, -70,-30]}
],
"maria": [
{"n": "Imbrium", "b": [[-16,34,15], [-26,40,9], [-6,31,9], [-30,30,7]]},
{"n": "Serenitatis", "t": 1, "b": [[17.5,27,10], [23,19,5]]},
{"n": "Tranquillitatis", "t": 2, "b": [[31,8,11], [22,10,8], [40,4,7], [27,15,7]]},
{"n": "Crisium", "t": 2, "b": [[59,17,9]]},
{"n": "Fecunditatis", "b": [[52,-6,9], [48,-1,7], [55,-14,7], [46,-12,6]]},
{"n": "Nectaris", "b": [[35,-15,6]]},
{"n": "Nubium", "b": [[-17,-20,11], [-10,-13,6]]},
{"n": "Humorum", "b": [[-39,-24,7]]},
{"n": "Procellarum", "t": 0, "b": [[-57,18,15], [-48,6,13], [-62,32,10], [-44,26,11], [-36,12,10], [-63,2,10], [-55,-8,9], [-40,-2,8], [-70,15,9]]},
{"n": "Insularum and Cognitum", "b": [[-31,7,8], [-23,-10,5]]},
{"n": "Vaporum and Aestuum", "b": [[4,13,4], [-8,12,3.5], [-1,14,3]]},
{"n": "Frigoris", "b": [[-44,54,4], [-36,55.5,4.5], [-27,56.5,3.5], [-18,57,4], [-9,57.5,3.5], [0,58,4], [9,58,3.5], [18,57,4], [27,56,3.5], [35,54.5,3]]},
{"n": "Smythii and Marginis", "b": [[87,1,5], [86,13,4]]}
],
"mars": [
{"n": "Syrtis Major", "b": [[70,8,8], [66,18,5.5], [74,-2,6]]},
{"n": "Sinus Sabaeus and Meridiani", "b": [[0,-5,6], [18,-8,7], [38,-10,6]]},
{"n": "Mare Erythraeum", "b": [[-40,-25,11], [-25,-20,7]]},
{"n": "Mare Acidalium", "b": [[-30,47,9], [-20,40,6]]},
{"n": "Mare Tyrrhenum", "b": [[100,-20,9]]},
{"n": "Mare Cimmerium", "b": [[140,-25,10]]},
{"n": "Mare Sirenum", "b": [[-155,-30,9]]},
{"n": "Solis Lacus", "b": [[-90,-26,5]]},
{"n": "Utopia", "b": [[115,46,10]]}
],
"craters": [
{"n": "Tycho", "p": [-11,-43, 1.6], "c": "bright", "rays": 1},
{"n": "Copernicus", "p": [-20,10, 1.7], "c": "bright"},
{"n": "Kepler", "p": [-38,8, 1.1], "c": "bright"},
{"n": "Aristarchus", "p": [-47.5,24, 1.0], "c": "bright"},
{"n": "Plato", "p": [-9,51.6, 1.8], "c": "dark"},
{"n": "Grimaldi", "p": [-68,-5, 2.4], "c": "dark"},
{"n": "Clavius", "p": [-14,-58, 3.4], "c": "ring"},
{"n": "Ptolemaeus", "p": [-2,-9, 2.5], "c": "ring"},
{"n": "Theophilus", "p": [26,-11, 1.7], "c": "ring"},
{"n": "Petavius", "p": [60,-25, 2.4], "c": "ring"},
{"n": "Langrenus", "p": [61,-9, 2.0], "c": "ring"},
{"n": "Maginus", "p": [-6,-50, 2.4], "c": "ring"},
{"n": "Walter", "p": [1,-33, 2.1], "c": "ring"},
{"n": "Schickard", "p": [-55,-44, 3.0], "c": "ring"},
{"n": "Proclus", "p": [47,16, 0.8], "c": "bright"},
{"n": "Stevinus", "p": [54,-32.5, 0.8], "c": "bright"}
],
"palette": {
"ink": ["--f-ink", "#2a323d"], "muted": ["--f-muted", "#66717d"], "paper": ["--paper", "#fffdf8"], "light": ["--f-ray-u", "#c98a12"],
"key": [null, "#d2691e"], "accent": ["--accent", "#9a6b1c"], "umb": ["--f-umb", "rgba(25,32,48,0.82)"], "pen": ["--f-pen", "rgba(25,32,48,0.22)"],
"moonline": ["--f-moon-line", "#8e8778"], "onsky": [null, "#c9d3df"], "sky": ["--sky", "#0b1422"], "white": [null, "#ffffff"], "dark": [null, "#2a323d"]
}
};
/*KIT-DATA-END*/

const D2R = Math.PI / 180;
const TAU = 2 * Math.PI;

/** One decimal, half up, no trailing ".0" (the same digits as bodies.py's f()). */
export function f(x) {
  const n = Math.floor(x * 10 + 0.5), a = Math.abs(n);
  return (n < 0 ? '-' : '') + Math.floor(a / 10) + (a % 10 ? '.' + (a % 10) : '');
}
/** Two decimals, half up, trailing zeros dropped (scales). */
export function f2(x) {
  const n = Math.floor(x * 100 + 0.5), a = Math.abs(n), d = a % 100;
  return (n < 0 ? '-' : '') + Math.floor(a / 100) + (d ? '.' + String(d).padStart(2, '0').replace(/0$/, '') : '');
}
/** Numbers in labels: thousands with commas, a real minus sign, d decimals. */
export function num(x, d = 0) {
  const s = Math.abs(x).toFixed(d), [i, fr] = s.split('.');
  const g = i.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (x < 0 && +s !== 0 ? '−' : '') + g + (fr ? '.' + fr : '');
}
function esc(t) { return String(t).replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;'); }

/** Paint: a themed role -> attribute and style text, e.g. paint('stroke', 'ink'). */
export function paint(prop, role) {
  const p = DATA.palette[role];
  if (!p) return `${prop}="${role}"`;
  return p[0] ? `${prop}="${p[1]}" style="${prop}:var(${p[0]},${p[1]})"` : `${prop}="${p[1]}"`;
}
function col(role) { const p = DATA.palette[role]; return p ? (p[0] ? `var(${p[0]},${p[1]})` : p[1]) : role; }

// --------------------------------------------------------------- geometry of spheres
/** A point at (lon, lat) on a unit sphere seen from (lon0, lat0), image turned counterclockwise by rot: [x, y up, z toward us]. */
function view(lon, lat, v) {
  const l = (lon - v.lon) * D2R, p = lat * D2R, p0 = v.lat * D2R;
  const cp = Math.cos(p), sp = Math.sin(p), cl = Math.cos(l);
  const x = cp * Math.sin(l), y = Math.cos(p0) * sp - Math.sin(p0) * cp * cl, z = Math.sin(p0) * sp + Math.cos(p0) * cp * cl;
  const c = Math.cos(v.rot * D2R), s = Math.sin(v.rot * D2R);
  return [x * c - y * s, x * s + y * c, z];
}
/** A small circle (radius rho degrees) round (lon, lat) on the sphere, as lon/lat points; wobble makes it irregular. */
function blob(lon, lat, rho, n, seed) {
  const out = [], p1 = lat * D2R, l1 = lon * D2R;
  for (let i = 0; i < n; i++) {
    const t = TAU * i / n, w = 1 + 0.08 * Math.sin(3 * t + seed) + 0.05 * Math.sin(5 * t + 2.1 * seed);
    const d = rho * w * D2R;
    const p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(t));
    const l2 = l1 + Math.atan2(Math.sin(t) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));
    out.push(l2 / D2R, p2 / D2R);
  }
  return out;
}
/** Densify a lon/lat ring (steps of at most 3 degrees), keep every `skip`-th point. */
function dense(p, skip) {
  const out = [], n = p.length / 2;
  for (let i = 0; i < n; i += skip) {
    const j = Math.min(i + skip, n) % n, a0 = p[2 * i], b0 = p[2 * i + 1], b1 = p[2 * j + 1];
    let a1 = p[2 * j];
    if (a1 - a0 > 180) a1 -= 360; else if (a0 - a1 > 180) a1 += 360;
    const m = Math.max(1, Math.ceil(Math.max(Math.abs(a1 - a0), Math.abs(b1 - b0)) / 3));
    for (let k = 0; k < m; k++) out.push(a0 + (a1 - a0) * k / m, b0 + (b1 - b0) * k / m);
  }
  return out;
}
/** Orthographic projection of a lon/lat ring onto a disc: the part behind the globe is laid along the limb. '' if all behind. */
function ring(p, v, cx, cy, r, sy = 1) {
  const P = [];
  for (let i = 0; i < p.length; i += 2) P.push(view(p[i], p[i + 1], v));
  if (!P.some((q) => q[2] >= 0)) return '';
  const out = [];
  const limb = (q) => { const d = Math.hypot(q[0], q[1]) || 1e-9; return [q[0] / d, q[1] / d, 1]; };
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    out.push(a[2] >= 0 ? [a[0], a[1], 0] : limb(a));
    if ((a[2] >= 0) !== (b[2] >= 0)) {
      const t = a[2] / (a[2] - b[2]);
      out.push(limb([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]));
    }
  }
  const pts = [];
  for (let i = 0; i < out.length; i++) {
    const a = out[i], b = out[(i + 1) % out.length];
    pts.push(a);
    if (a[2] && b[2]) {                    // both on the limb: follow the limb the short way
      const t0 = Math.atan2(a[1], a[0]); let dt = Math.atan2(b[1], b[0]) - t0;
      if (dt > Math.PI) dt -= TAU; if (dt < -Math.PI) dt += TAU;
      const m = Math.floor(Math.abs(dt) / 0.12);
      for (let k = 1; k <= m; k++) { const t = t0 + dt * k / (m + 1); pts.push([Math.cos(t), Math.sin(t), 1]); }
    }
  }
  return 'M' + pts.map((q) => `${f(cx + r * q[0])},${f(cy - r * sy * q[1])}`).join('L') + 'Z';
}
/** The lit part of a disc: lit fraction k (0..1), lit limb toward screen angle `dir` (degrees). As a path centred on 0,0. */
function litPath(r, k, ry = r) {
  const ex = r * Math.abs(2 * k - 1);
  return `M0,${f(-ry)}A${f(r)},${f(ry)} 0 0,1 0,${f(ry)}A${f(ex)},${f(ry)} 0 0,${k >= 0.5 ? 1 : 0} 0,${f(-ry)}Z`;
}

// --------------------------------------------------------------- the kit
let SERIAL = 0;
/** A drawing kit for one figure instance. prefix: unique on the page (static figures: the figure's own name). */
export function kit(prefix) {
  const P = prefix || `k${++SERIAL}`;
  let n = 0;
  const id = (what) => `${P}-${what}${++n}`;
  const K = {};
  K.reset = () => { n = 0; return K; };
  K.id = id;

  // ---------- shared pieces of a body
  /** radial gradient (objectBoundingBox) from stops [[offset, colour, opacity], ...] */
  const radial = (gid, stops, extra = '') => `<radialGradient id="${gid}" ${extra}>` +
    stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null || a === 1 ? '' : ` stop-opacity="${a}"`}/>`).join('') + '</radialGradient>';
  /** the night side over a disc (clipped), soft-edged when big enough */
  const night = (x, y, r, ry, o, clip) => {
    if (o.sun == null) return '';
    const k = o.lit == null ? 0.5 : o.lit, dark = o.dark == null ? 0.9 : o.dark;
    if (k >= 0.999) return '';
    let defs = '', filt = '';
    if (r >= 10) { const fid = id('soft'); defs = `<filter id="${fid}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${f(Math.max(0.6, r * (o.soft || 0.03)))}"/></filter>`; filt = ` filter="url(#${fid})"`; }
    return `${defs ? `<defs>${defs}</defs>` : ''}<g clip-path="url(#${clip})"><g transform="translate(${f(x)},${f(y)}) rotate(${f(-(o.sun + 180))})">` +
      `<path d="${litPath(r, 1 - k, ry)}" fill="${o.nightColor || '#07090d'}" fill-opacity="${dark}"${filt}/></g></g>`;
  };
  /** a sphere: base colour, features (a function given the clip id), limb shading, night side, a thin rim */
  const sphere = (x, y, r, o, base, feats, limbCol = '#000', limbA = 0.38, ry = r) => {
    const cid = id('clip'), gid = id('limb');
    let s = `<g class="kb"><defs><clipPath id="${cid}"><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r)}" ry="${f(ry)}"/></clipPath>` +
      radial(gid, [[0.55, limbCol, 0], [0.86, limbCol, limbA * 0.45], [1, limbCol, limbA]]) + '</defs>';
    s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r)}" ry="${f(ry)}" fill="${base}"/>`;
    if (feats) s += `<g clip-path="url(#${cid})">${feats(cid)}</g>`;
    s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r)}" ry="${f(ry)}" fill="url(#${gid})"/>`;
    s += night(x, y, r, ry, o, cid);
    if (o.rim !== false) s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r)}" ry="${f(ry)}" fill="none" stroke="${o.rimColor || '#000'}" stroke-opacity="${o.rimOpacity == null ? 0.25 : o.rimOpacity}" stroke-width="${rimW(r)}"/>`;
    return s + '</g>';
  };
  const rimW = (r) => f(Math.max(0.5, Math.min(1.2, r * 0.03)));

  // ---------- the Sun
  /** The Sun: a warm disc, limb-darkened, with a soft glow. Never rays. o: { glow: true, limb: true } */
  K.sun = (x, y, r, o = {}) => {
    const gid = id('sun'), hid = id('glow');
    const big = r >= 7, glowR = r * (r < 10 ? 2.1 : 1.5);
    let s = '<g class="kb"><defs>';
    if (o.glow !== false) s += radial(hid, [[r < 10 ? 0.47 : 0.65, '#ffc94a', 0.55], [1, '#ffc94a', 0]], `cx="${f(x)}" cy="${f(y)}" r="${f(glowR)}" gradientUnits="userSpaceOnUse"`);
    s += big && o.limb !== false
      ? radial(gid, [[0, '#fff6d8'], [0.5, '#ffe27e'], [0.82, '#ffc53e'], [1, '#f09a1c']])
      : radial(gid, [[0, '#ffe58a'], [1, '#f6b52e']]);
    s += '</defs>';
    if (o.glow !== false) s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(glowR)}" fill="url(#${hid})"/>`;
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${gid})" stroke="#d98a12" stroke-opacity="0.55" stroke-width="${rimW(r)}"/>`;
    return s + '</g>';
  };

  // ---------- the Earth
  /** The Earth, orthographic. o: { lon, lat: the point facing us (default 15, 15; lat 90 = above the North Pole),
   *  rot: turn the picture counterclockwise (degrees), sun: screen direction of the Sun (null = no night side), lit: lit fraction
   *  (default 0.5), place: [lon, lat] marks a city, axis: true draws the axis, detail: override the radius used to choose detail,
   *  map: false = no continents (wherever a map would put real places at exaggerated angles),
   *  cut: true = a cut through the Earth (the cut face with the surface as a thin blue rim; lines and labels go on top) } */
  K.earth = (x, y, r, o = {}) => {
    const v = { lon: o.lon == null ? 15 : o.lon, lat: o.lat == null ? 15 : o.lat, rot: o.rot || 0 };
    const d = o.detail || r;
    const oid = id('sea');
    if (o.cut) {               // a cut through the Earth: the cut face, the surface as a thin blue rim
      const w = Math.max(1.5, r * 0.03);
      return `<g class="kb"><defs>${radial(oid, [[0, '#efe3cc'], [0.8, '#e3d2b2'], [1, '#d3bd96']])}</defs>` +
        `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${oid})"/>` +
        `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r - w / 2)}" fill="none" stroke="#2862ab" stroke-width="${f(w)}"/>` +
        `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="none" stroke="#1c3f73" stroke-opacity="0.6" stroke-width="0.8"/></g>`;
    }
    let s = `<g class="kb"><defs>${radial(oid, [[0, '#2f74c4'], [0.75, '#2862ab'], [1, '#1c4b8e']])}</defs>`;
    const feats = () => {
      let g = '';
      if (d < 7 || o.map === false) return '';
      const rank = d < 18 ? 1 : d < 40 ? 2 : 3, skip = d < 12 ? 3 : d < 24 ? 2 : 1;
      let land = '', ice = '';
      for (const L of DATA.land) {
        if (L.k > rank) continue;
        const path = ring(dense(L.p, skip), v, x, y, r);
        if (!path) continue;
        if (L.c === 'ice') ice += path; else land += path;
      }
      const lid = id('land');
      g += `<path id="${lid}" d="${land}" fill="#6c9a4f"/>`;
      if (d >= 26) {
        const cl = id('landclip');
        let des = '';
        for (const D of DATA.desert) des += ring(dense(D.p, 1), v, x, y, r);
        let soft = '';
        if (d >= 40) { const fid = id('dsoft'); g += `<filter id="${fid}" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${f(r * 0.012)}"/></filter>`; soft = ` filter="url(#${fid})"`; }
        g += `<clipPath id="${cl}"><use href="#${lid}"/></clipPath><g clip-path="url(#${cl})"><path d="${des}" fill="#c8b07a" fill-opacity="0.85"${soft}/></g>`;
        let w = '';
        for (const Wt of DATA.water) w += ring(dense(Wt.p, 1), v, x, y, r);
        g += `<path d="${w}" fill="#2a68b5"/>`;
      }
      if (ice) g += `<path d="${ice}" fill="#eef3f6"/>`;
      return g;
    };
    s += sphere(x, y, r, Object.assign({ nightColor: '#040c1e', dark: 0.66, soft: 0.06 }, o), `url(#${oid})`, feats, '#0a1a3a', 0.42);
    if (d >= 14) s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r - Math.max(0.4, r * 0.015))}" fill="none" stroke="#a8d4ff" stroke-opacity="0.35" stroke-width="${f(Math.max(0.8, r * 0.03))}"/>`;
    if (o.axis) s += K.axis(x, y, r, v, o.axisLength || 1.32);
    if (o.place) {
      const q = view(o.place[0], o.place[1], v);
      if (q[2] >= 0) {
        const pr = Math.max(2, Math.min(4.5, r * 0.06));
        s += `<circle cx="${f(x + r * q[0])}" cy="${f(y - r * q[1])}" r="${f(pr)}" fill="#e2452c" stroke="#fff" stroke-width="${f(Math.max(1, pr * 0.45))}"/>`;
      }
    }
    return s + '</g>';
  };
  /** The axis of a sphere seen as in K.earth: drawn where it sticks out of the globe and is not hidden behind it. */
  K.axis = (x, y, r, v, len = 1.32) => {
    let s = '';
    for (const sg of [1, -1]) {
      const q = view(0, 90 * sg, v), h = Math.hypot(q[0], q[1]);
      if (h < 0.02) continue;
      const t0 = q[2] >= 0 ? 1 : Math.max(1, 1 / h);
      if (t0 >= len) continue;
      s += `<line x1="${f(x + r * q[0] * t0)}" y1="${f(y - r * q[1] * t0)}" x2="${f(x + r * q[0] * len)}" y2="${f(y - r * q[1] * len)}" ${paint('stroke', 'ink')} stroke-width="1.6" stroke-linecap="round"/>`;
      if (sg === 1 && q[2] >= 0) s += `<circle cx="${f(x + r * q[0])}" cy="${f(y - r * q[1])}" r="${f(Math.max(1.2, r * 0.025))}" ${paint('fill', 'ink')}/>`;
    }
    return s;
  };

  // ---------- the Moon
  /** The Moon: grey highlands, the maria where they are on the near side. o: { sun: direction of the lit limb (null = full),
   *  lit: lit fraction, earthshine: true shows the dark part faintly, lon, lat: libration (default 0, 0), rot,
   *  top: true = the plain disc for orbit diagrams (give sun; near: screen direction of the near side marks it) } */
  K.moon = (x, y, r, o = {}) => {
    const v = { lon: o.lon || 0, lat: o.lat || 0, rot: o.rot || 0 };
    const d = o.detail || r;
    if (o.top) {
      const feats = () => o.near == null || d < 6 ? '' :
        `<g transform="translate(${f(x)},${f(y)}) rotate(${f(-o.near)})"><circle cx="${f(r * 0.62)}" cy="0" r="${f(r * 0.16)}" fill="#86827b"/></g>`;
      return sphere(x, y, r, Object.assign({ lit: 0.5, dark: 0.88, nightColor: '#0d1118', rimColor: col('moonline'), rimOpacity: 0.9 }, o), '#cdc8bd', feats, '#3a3630', 0.3);
    }
    const feats = () => {
      if (d < 3) return '';
      let g = '';
      const m = ['', '', ''];
      const nb = d < 8 ? 10 : d < 30 ? 16 : 26;
      DATA.maria.forEach((M, i) => {
        M.b.forEach((b, j) => { if (d < 8 && b[2] < 7) return; m[d < 22 ? 1 : M.t == null ? 1 : M.t] += ring(blob(b[0], b[1], b[2], nb, i * 1.7 + j * 0.9), v, x, y, r); });
      });
      let soft = '';
      if (d >= 40) { const fid = id('msoft'); g += `<filter id="${fid}" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="${f(r * 0.008)}"/></filter>`; soft = ` filter="url(#${fid})"`; }
      for (const t of [0, 1, 2]) if (m[t]) g += `<path d="${m[t]}" fill="${['#928e86', '#86827b', '#7b776f'][t]}"${soft}/>`;
      if (d >= 22) {
        for (const c of DATA.craters) {
          const q = view(c.p[0], c.p[1], v);
          if (q[2] < 0.15 || (c.c === 'ring' && d < 50)) continue;
          const cr = Math.max(0.7, r * c.p[2] / 90 * 1.2);
          const cx = x + r * q[0], cy = y - r * q[1];
          if (c.rays && d >= 40) {
            const hid = id('rays');
            g += `<defs>${radial(hid, [[0, '#f4f1ea', 0.55], [1, '#f4f1ea', 0]])}</defs><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.2)}" fill="url(#${hid})"/>`;
          }
          const el = (rr, more) => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rr)}" ry="${f(rr * Math.max(0.3, q[2]))}" transform="rotate(${f(-Math.atan2(q[1], q[0]) / D2R + 90)} ${f(cx)} ${f(cy)})" ${more}/>`;
          if (c.c === 'ring') g += el(cr, `fill="#bdb8ad" stroke="#9e998f" stroke-width="${f(Math.max(0.5, cr * 0.28))}"`) + el(cr * 0.75, `fill="none" stroke="#e2ded5" stroke-opacity="0.6" stroke-width="${f(Math.max(0.4, cr * 0.12))}"`);
          else g += el(cr, c.c === 'bright' ? 'fill="#f1eee6" fill-opacity="0.85"' : 'fill="#7d7972" fill-opacity="0.9"');
        }
      }
      return g;
    };
    const oo = Object.assign({}, o);
    if (o.sun != null) { oo.lit = o.lit == null ? 0.5 : o.lit; oo.dark = o.earthshine ? 0.72 : 0.9; oo.nightColor = '#0d1118'; }
    return sphere(x, y, r, Object.assign(oo, { rimColor: col('moonline'), rimOpacity: 0.9 }), '#d0cbc0', feats, '#3a3630', 0.3);
  };

  // ---------- planets
  const spots = (x, y, r, list, fill, op = 1) => list.map(([a, b, c, e = 1, t = 0]) =>
    `<ellipse cx="${f(x + a * r)}" cy="${f(y - b * r)}" rx="${f(c * r)}" ry="${f(c * r * e)}" transform="rotate(${f(-t)} ${f(x + a * r)} ${f(y - b * r)})" fill="${fill}"${op === 1 ? '' : ` fill-opacity="${op}"`}/>`).join('');
  const turn = (x, y, rot, inner) => rot ? `<g transform="rotate(${f(-rot)} ${f(x)} ${f(y)})">${inner}</g>` : inner;
  /** Mercury: grey-brown, mottled. */
  K.mercury = (x, y, r, o = {}) => sphere(x, y, r, o, '#a69d93', () => r < 6 ? '' :
    spots(x, y, r, [[-0.3, 0.35, 0.28, 0.7, 20], [0.35, -0.1, 0.22, 0.8], [-0.1, -0.45, 0.2, 0.6, -30], [0.45, 0.45, 0.12]], '#857c72', 0.75) +
    (r >= 12 ? spots(x, y, r, [[0.05, 0.1, 0.06], [-0.5, -0.1, 0.05], [0.25, 0.6, 0.04]], '#d8d1c6', 0.9) : ''), '#000', 0.4);
  /** Venus: pale cream cloud tops, faint streaks; phases with sun and lit. */
  K.venus = (x, y, r, o = {}) => sphere(x, y, r, o, '#eadcb2', () => r < 8 ? '' :
    turn(x, y, 25, spots(x, y, r, [[0, 0.35, 0.95, 0.16], [0, -0.1, 0.95, 0.12], [0, -0.5, 0.8, 0.14]], '#d8c58f', 0.55)), '#6b5a2e', 0.35);
  /** Mars: rust, dark markings, a white polar cap. */
  K.mars = (x, y, r, o = {}) => {
    const v = { lon: o.lon == null ? 60 : o.lon, lat: o.lat == null ? 15 : o.lat, rot: o.rot || 0 };
    const feats = () => {
      if (r < 4) return '';
      let m = '', g = '';
      const nb = r < 12 ? 12 : 20;
      if (r >= 5) DATA.mars.forEach((M, i) => M.b.forEach((b, j) => { m += ring(blob(b[0], b[1], b[2], nb, i * 1.3 + j), v, x, y, r); }));
      let soft = '';
      if (r >= 24) { const fid = id('msoft'); g += `<filter id="${fid}" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="${f(r * 0.025)}"/></filter>`; soft = ` filter="url(#${fid})"`; }
      if (m) g += `<path d="${m}" fill="#7a3d24" fill-opacity="0.5"${soft}/>`;
      const cap = [];
      for (let l = 0; l < 360; l += 20) cap.push(l, 78 + 2 * Math.sin(l * 3 * D2R));
      return g + `<path d="${ring(cap, v, x, y, r)}" fill="#f6f2ea"/>`;
    };
    return sphere(x, y, r, o, '#c76a3f', feats, '#2a0e04', 0.42);
  };
  /** Jupiter: oblate, cream zones and brown belts; the Great Red Spot from 18 units radius (o.grs: false hides it). */
  K.jupiter = (x, y, r, o = {}) => {
    const ry = r * 0.935;
    const feats = () => {
      if (r < 3) return '';
      const bands = r < 8 ? [[0.08, 0.32, '#b98d60'], [-0.08, -0.34, '#b98d60']] :
        [[0.6, 1.0, '#b8a88e'], [0.42, 0.5, '#c9ab84'], [0.1, 0.3, '#b98b62'], [0.16, 0.22, '#a9784f'], [-0.08, -0.33, '#b4835a'], [-0.18, -0.26, '#a37049'], [-0.45, -0.52, '#c9ab84'], [-0.6, -1.0, '#b8a88e']];
      let g = bands.map(([a, b, c]) => `<rect x="${f(x - r)}" y="${f(y - Math.max(a, b) * ry)}" width="${f(2 * r)}" height="${f(Math.abs(a - b) * ry)}" fill="${c}" fill-opacity="0.75"/>`).join('');
      if (r >= 20) { const fid = id('jsoft'); g = `<filter id="${fid}"><feGaussianBlur stdDeviation="${f(r * 0.012)}"/></filter><g filter="url(#${fid})">${g}</g>`; }
      if (r >= 18 && o.grs !== false) g += spots(x, y, r, [[0.28, -0.39, 0.13, 0.6]], '#c4603b', 0.9);
      return turn(x, y, o.rot || 0, g);
    };
    return sphere(x, y, r, o, '#ecdcbc', feats, '#3a2a14', 0.42, ry);
  };
  /** Saturn with its rings. o: { tilt: ring opening in degrees (default 20; + = we see the north face), rot } */
  K.saturn = (x, y, r, o = {}) => {
    const B = o.tilt == null ? 20 : o.tilt, sb = Math.sin(Math.abs(B) * D2R), ry = r * 0.9, rot = o.rot || 0;
    const ring = (half) => {
      const cid = id('half'), up = (B >= 0) === (half === 'back');
      const R = (k) => [r * k, r * k * sb];
      const ann = (k0, k1, fill, op) => { const [a0, b0] = R(k1), [a1, b1] = R(k0);
        return `<path d="M${f(x - a0)},${f(y)}a${f(a0)},${f(b0)} 0 1,0 ${f(2 * a0)},0a${f(a0)},${f(b0)} 0 1,0 ${f(-2 * a0)},0Z` +
          `M${f(x - a1)},${f(y)}a${f(a1)},${f(b1)} 0 1,0 ${f(2 * a1)},0a${f(a1)},${f(b1)} 0 1,0 ${f(-2 * a1)},0Z" fill="${fill}" fill-opacity="${op}" fill-rule="evenodd"` + (op === 1 ? ` stroke="#5c4a26" stroke-opacity="0.4" stroke-width="${rimW(r)}"` : '') + '/>'; };
      let g = `<defs><clipPath id="${cid}"><rect x="${f(x - 2.5 * r)}" y="${f(up ? y - 2.5 * r : y)}" width="${f(5 * r)}" height="${f(2.5 * r)}"/></clipPath></defs><g clip-path="url(#${cid})">`;
      if (r < 6) g += ann(1.3, 2.25, '#d8c89c', 1);
      else g += ann(1.24, 1.52, '#bfae86', 0.45) + ann(1.52, 1.95, '#e6d6a8', 1) + ann(2.03, 2.27, '#cbbb90', 1);
      return g + '</g>';
    };
    const feats = () => r < 5 ? '' : [[0.3, 0.5, '#d9c48c'], [-0.05, 0.12, '#e8d6a3'], [-0.35, -0.6, '#d5bd85'], [0.75, 1, '#c9b88e']]
      .map(([a, b, c]) => `<rect x="${f(x - r)}" y="${f(y - Math.max(a, b) * ry)}" width="${f(2 * r)}" height="${f(Math.abs(b - a) * ry)}" fill="${c}" fill-opacity="0.8"/>`).join('');
    return `<g class="kb">${turn(x, y, rot, ring('back') + sphere(x, y, r, o, '#e5d19c', feats, '#3a2a10', 0.4, ry) + ring('front'))}</g>`;
  };
  /** Uranus: pale cyan, nearly featureless. */
  K.uranus = (x, y, r, o = {}) => sphere(x, y, r, o, '#afdfe4', null, '#1d4a55', 0.4);
  /** Neptune: deep blue, a darker band and a dark spot. */
  K.neptune = (x, y, r, o = {}) => sphere(x, y, r, o, '#4a72d8', () => r < 8 ? '' :
    `<rect x="${f(x - r)}" y="${f(y + 0.25 * r)}" width="${f(2 * r)}" height="${f(0.22 * r)}" fill="#3d62c8" fill-opacity="0.6"/>` +
    (r >= 14 ? spots(x, y, r, [[-0.25, -0.2, 0.11, 0.55]], '#2c4396', 0.8) : ''), '#08153a', 0.45);
  /** Jupiter's big moons: name = 'io' | 'europa' | 'ganymede' | 'callisto'. */
  K.galilean = (name, x, y, r, o = {}) => {
    const M = { io: ['#e4c45e', '#b8682f', '#f6ecb0'], europa: ['#e4dccb', '#b08f6c', '#f6f2e8'], ganymede: ['#a89a84', '#7d705e', '#cfc6b4'], callisto: ['#73695b', '#554c40', '#b7ad9c'] }[name] || ['#aaa', '#888', '#ccc'];
    return sphere(x, y, r, o, M[0], () => r < 5 ? '' : spots(x, y, r, [[-0.3, 0.3, 0.2], [0.35, -0.2, 0.24, 0.7], [0.1, 0.55, 0.12]], M[1], 0.75) + spots(x, y, r, [[0.3, 0.35, 0.1], [-0.4, -0.35, 0.12]], M[2], 0.85), '#000', 0.4);
  };
  K.planet = (name, x, y, r, o = {}) => (K[name] ? K[name](x, y, r, o) : K.galilean(name, x, y, r, o));
  /** An asteroid: a lumpy grey-brown rock, lit from o.sun (default 135). seed changes the shape. */
  K.asteroid = (x, y, r, o = {}) => {
    const sd = o.seed || 1, N = 30, gid = id('rock'), sun = o.sun == null ? 135 : o.sun;
    let d = '';
    for (let i = 0; i < N; i++) {
      const t = TAU * i / N, w = 1 + 0.2 * Math.sin(2 * t + sd) + 0.1 * Math.sin(3 * t + 2 * sd) + 0.06 * Math.sin(5 * t + 3.3 * sd);
      d += (i ? 'L' : 'M') + `${f(x + r * 1.15 * w * Math.cos(t))},${f(y - r * 0.8 * w * Math.sin(t))}`;
    }
    const gx = Math.cos(sun * D2R), gy = -Math.sin(sun * D2R);
    let s = `<g class="kb"><defs><linearGradient id="${gid}" x1="${f(0.5 + 0.5 * gx)}" y1="${f(0.5 + 0.5 * gy)}" x2="${f(0.5 - 0.5 * gx)}" y2="${f(0.5 - 0.5 * gy)}"><stop offset="0" stop-color="#aea394"/><stop offset="1" stop-color="#4d463e"/></linearGradient></defs>`;
    s += `<path d="${d}Z" fill="url(#${gid})" stroke="#000" stroke-opacity="0.3" stroke-width="${rimW(r)}" stroke-linejoin="round"/>`;
    if (r >= 10) s += spots(x, y, r, [[-0.3, 0.15, 0.16, 0.7], [0.35, -0.2, 0.12, 0.7], [0.05, 0.35, 0.08, 0.6]], '#3f3933', 0.45);
    return s + '</g>';
  };
  /** A comet: nucleus, coma, and the tails pointing away from the Sun. o: { tail: screen direction of the tails (default 0), length (default 7 r) } */
  K.comet = (x, y, r, o = {}) => {
    const a = (o.tail == null ? 0 : o.tail) * D2R, L = o.length || r * 7, ux = Math.cos(a), uy = -Math.sin(a), px = -uy, py = ux;
    const ion = id('ion'), dust = id('dust'), coma = id('coma');
    const lg = (gid, c) => `<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${f(x)}" y1="${f(y)}" x2="${f(x + L * ux)}" y2="${f(y + L * uy)}"><stop offset="0" stop-color="${c}" stop-opacity="0.85"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`;
    let s = `<g class="kb"><defs>${lg(ion, '#6f9fe0')}${lg(dust, '#d6ac5c')}${radial(coma, [[0, '#ffffff'], [0.35, '#cfe2f5', 0.85], [1, '#8fb4dc', 0]])}</defs>`;
    const P = (t, w) => `${f(x + t * ux + w * px)},${f(y + t * uy + w * py)}`;
    // dust: wider and bent back along the orbit
    s += `<path d="M${P(0, r * 0.7)}Q${P(L * 0.55, r * 1.2)} ${P(L * 0.95, r * 2.6)}L${P(L * 0.85, r * 0.2)}Q${P(L * 0.5, -r * 0.1)} ${P(0, -r * 0.6)}Z" fill="url(#${dust})"/>`;
    s += `<path d="M${P(0, r * 0.35)}L${P(L, r * 0.5)}L${P(L, -r * 0.25)}L${P(0, -r * 0.35)}Z" fill="url(#${ion})"/>`;
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${coma})"/>`;
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(Math.max(0.8, r * 0.14))}" fill="#fffef6" stroke="#5c6a7a" stroke-opacity="0.5" stroke-width="0.5"/>`;
    return s + '</g>';
  };
  /** A star: a point with a soft glow, coloured by temperature (kelvin). r = the core's radius (brightness). */
  K.star = (x, y, r, o = {}) => {
    const c = starColour(o.temp || 5800), gid = id('star'), G = r * (o.glow == null ? 3.2 : o.glow);
    return `<g class="kb"><defs>${radial(gid, [[0, c, 0.75], [0.3, c, 0.35], [1, c, 0]])}</defs>` +
      (o.glow === 0 ? '' : `<circle cx="${f(x)}" cy="${f(y)}" r="${f(G)}" fill="url(#${gid})"/>`) +
      `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}" ${paint('stroke', 'ink')} stroke-opacity="0.55" stroke-width="${f(Math.max(0.6, r * 0.14))}"/></g>`;
  };
  /** A galaxy: an oval smudge with a bright core. o: { ratio: minor/major (default 0.45), rot (degrees) } */
  K.galaxy = (x, y, r, o = {}) => {
    const gid = id('gal'), q = o.ratio == null ? 0.45 : o.ratio;
    return `<g class="kb"><defs>${radial(gid, [[0, '#fff6df'], [0.18, '#f2dcae', 0.95], [0.55, '#9ea9dc', 0.6], [1, '#9ea9dc', 0]])}</defs>` +
      `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r)}" ry="${f(r * q)}" transform="rotate(${f(-(o.rot || 0))} ${f(x)} ${f(y)})" fill="url(#${gid})"/>` +
      `<circle cx="${f(x)}" cy="${f(y)}" r="${f(Math.max(0.8, r * 0.08))}" fill="#fffaf0"/></g>`;
  };

  // ---------- lines: rays, arrows, orbits, arcs, brackets
  const STY = {
    light: ['light', 1.5, ''], sight: ['muted', 1.3, '6 4'], key: ['key', 2.4, ''], ink: ['ink', 1.4, ''], line: ['ink', 1.2, ''],
    guide: ['muted', 1, '2 4'], orbit: ['muted', 1.2, '4 5'], faint: ['muted', 1, ''], onbody: ['white', 1.2, '4 3'], oncut: ['dark', 1.2, ''],
  };
  const stroke = (kind, width) => { const [c, w, d] = STY[kind] || STY.ink; return `fill="none" stroke="${DATA.palette[c][1]}" style="stroke:${col(c)}" stroke-width="${width == null ? w : width}"${d ? ` stroke-dasharray="${d}"` : ''} stroke-linecap="round"`; };
  const fillOf = (kind) => { const c = (STY[kind] || STY.ink)[0]; return `fill="${DATA.palette[c][1]}" style="fill:${col(c)}"`; };
  /** a filled arrowhead with its tip at (x, y), pointing along screen angle a (radians, math convention) */
  const head = (x, y, a, kind) => {
    const w = (STY[kind] || STY.ink)[1], L = Math.max(7, w * 4.2), h = L * 0.42, ux = Math.cos(a), uy = -Math.sin(a);
    return `<path d="M${f(x)},${f(y)}L${f(x - L * ux - h * uy)},${f(y - L * uy + h * ux)}L${f(x - L * 0.72 * ux)},${f(y - L * 0.72 * uy)}L${f(x - L * ux + h * uy)},${f(y - L * uy - h * ux)}Z" ${fillOf(kind)}/>`;
  };
  K.head = head;
  /** A straight ray or line. kind: 'light' (light travelling: gold, head at the end), 'sight' (a line of sight: grey dashed,
   *  no head), 'key' (the one that matters: orange), 'ink' (arrows), 'line' (geometry), 'guide' (construction, dotted),
   *  'orbit', 'faint', 'onbody' (white dashed, for lines across a dark body), 'oncut' (dark, across a cut face). o: { head: 'end'|'start'|'both'|'mid'|'none', width } */
  K.ray = (x1, y1, x2, y2, kind = 'light', o = {}) => {
    const hd = o.head || (kind === 'light' || kind === 'key' ? 'end' : 'none'), a = Math.atan2(-(y2 - y1), x2 - x1);
    const L = Math.max(7, (STY[kind] || STY.ink)[1] * 4.2) * 0.7, ux = Math.cos(a), uy = -Math.sin(a);
    const sx = hd === 'start' || hd === 'both' ? L : 0, ex = hd === 'end' || hd === 'both' ? L : 0;
    let s = `<line x1="${f(x1 + sx * ux)}" y1="${f(y1 + sx * uy)}" x2="${f(x2 - ex * ux)}" y2="${f(y2 - ex * uy)}" ${stroke(kind, o.width)}/>`;
    if (ex) s += head(x2, y2, a, kind);
    if (sx) s += head(x1, y1, a + Math.PI, kind);
    if (hd === 'mid') s += head((x1 + x2) / 2 + L * 0.6 * ux, (y1 + y2) / 2 + L * 0.6 * uy, a, kind);
    return s;
  };
  /** A motion arrow (ink, head at the end). */
  K.arrow = (x1, y1, x2, y2, kind = 'ink', o = {}) => K.ray(x1, y1, x2, y2, kind, Object.assign({ head: 'end' }, o));
  /** A polyline or curve as a path string in the same styles: K.path('M..', kind, { head: angle in degrees at the end }) */
  K.path = (d, kind = 'ink', o = {}) => `<path d="${d}" ${stroke(kind)}/>` + (o.end ? head(o.end[0], o.end[1], o.end[2] * D2R, kind) : '');
  /** An orbit: circle or ellipse (dashed). o: { ry, rot (degrees), arrow: screen angle on the orbit for a direction chevron, dir: +1 counterclockwise } */
  K.orbit = (cx, cy, rx, o = {}) => {
    const ry = o.ry || rx, rot = o.rot || 0;
    let s = `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}"${rot ? ` transform="rotate(${f(-rot)} ${f(cx)} ${f(cy)})"` : ''} ${stroke(o.kind || 'orbit')}/>`;
    if (o.arrow != null) {
      const t = o.arrow * D2R, c = Math.cos(rot * D2R), sn = Math.sin(rot * D2R), dir = o.dir || 1;
      const lx = rx * Math.cos(t), ly = ry * Math.sin(t), tx = -rx * Math.sin(t) * dir, ty = ry * Math.cos(t) * dir;
      const px = cx + lx * c - ly * sn, py = cy - (lx * sn + ly * c), ta = Math.atan2(tx * sn + ty * c, tx * c - ty * sn);
      s += head(px + 4 * Math.cos(ta), py - 4 * Math.sin(ta), ta, 'faint');
    }
    return s;
  };
  /** An angle arc at (cx, cy) from a0 to a1 (degrees, counterclockwise), with an optional label. o: { label, kind: 'ink'|'key', lr: label radius, head } */
  K.arc = (cx, cy, r, a0, a1, o = {}) => {
    const kind = o.kind || 'line', n = Math.max(6, Math.ceil(Math.abs(a1 - a0) / 4));
    let d = '';
    for (let i = 0; i <= n; i++) { const t = (a0 + (a1 - a0) * i / n) * D2R; d += (i ? 'L' : 'M') + `${f(cx + r * Math.cos(t))},${f(cy - r * Math.sin(t))}`; }
    let s = `<path d="${d}" ${stroke(kind)}/>`;
    if (o.head) { const t = a1 * D2R; s += head(cx + r * Math.cos(t), cy - r * Math.sin(t), t + (a1 > a0 ? 1 : -1) * Math.PI / 2, kind); }
    if (o.label != null) {
      const m = (a0 + a1) / 2 * D2R, lr = o.lr || r + 12;
      s += K.label(cx + lr * Math.cos(m), cy - lr * Math.sin(m) + 5, o.label, { anchor: 'middle', color: kind === 'key' ? 'key' : 'ink', size: o.size || 'md', italic: o.italic });
    }
    return s;
  };
  /** A right-angle mark at the corner (x, y) between screen directions a and b (degrees). */
  K.rightAngle = (x, y, a, b, s = 9, kind = 'line') => {
    const u = [Math.cos(a * D2R), -Math.sin(a * D2R)], w = [Math.cos(b * D2R), -Math.sin(b * D2R)];
    return `<path d="M${f(x + s * u[0])},${f(y + s * u[1])}L${f(x + s * (u[0] + w[0]))},${f(y + s * (u[1] + w[1]))}L${f(x + s * w[0])},${f(y + s * w[1])}" ${stroke(kind)}/>`;
  };
  /** A distance bracket from (x1, y1) to (x2, y2), set off by `off` to its left (screen), ticks at the ends, label in the middle. */
  K.bracket = (x1, y1, x2, y2, o = {}) => {
    const off = o.off == null ? 14 : o.off, L = Math.hypot(x2 - x1, y2 - y1) || 1, nx = (y2 - y1) / L, ny = -(x2 - x1) / L, t = 5;
    const ax = x1 + off * nx, ay = y1 + off * ny, bx = x2 + off * nx, by = y2 + off * ny;
    let s = `<path d="M${f(ax - t * nx)},${f(ay - t * ny)}L${f(ax + t * nx)},${f(ay + t * ny)}M${f(ax)},${f(ay)}L${f(bx)},${f(by)}M${f(bx - t * nx)},${f(by - t * ny)}L${f(bx + t * nx)},${f(by + t * ny)}" ${stroke(o.kind || 'line')}/>`;
    if (o.label != null) {
      const lo = o.lo == null ? 14 : o.lo;
      s += K.label((ax + bx) / 2 + lo * nx, (ay + by) / 2 + lo * ny + 5, o.label, { anchor: 'middle', size: o.size || 'sm', color: o.color || 'ink' });
    }
    return s;
  };
  /** Umbra and penumbra behind a body (bx, by, rb) lit by a source (sx, sy, R), to `len` beyond the body along the axis.
   *  o: { rays: true draws the edge rays from the source (gold for the umbra, grey dashed for the penumbra) } */
  K.shadow = (sx, sy, R, bx, by, rb, len, o = {}) => {
    const dx = bx - sx, dy = by - sy, d = Math.hypot(dx, dy), u = [dx / d, dy / d], p = [-u[1], u[0]];
    const tang = (sgnB, sin) => [1, -1].map((side) => { const c = Math.sqrt(Math.max(0, 1 - sin * sin)), n = [side * c * p[0] - sin * u[0], side * c * p[1] - sin * u[1]];
      return [[sx + R * n[0], sy + R * n[1]], [bx + sgnB * rb * n[0], by + sgnB * rb * n[1]]]; });
    const along = (A, B, t) => { const ex = B[0] - A[0], ey = B[1] - A[1], k = ((bx + u[0] * t - A[0]) * u[0] + (by + u[1] * t - A[1]) * u[1]) / (ex * u[0] + ey * u[1]); return [A[0] + ex * k, A[1] + ey * k]; };
    const U = tang(1, (R - rb) / d), Pn = tang(-1, (R + rb) / d);
    const apex = R > rb ? d * rb / (R - rb) : Infinity, ul = Math.min(len, apex);
    const pt = (q) => `${f(q[0])},${f(q[1])}`;
    let s = `<path d="M${pt(Pn[0][1])}L${pt(along(...Pn[0], len))}L${pt(along(...Pn[1], len))}L${pt(Pn[1][1])}Z" ${paint('fill', 'pen')}/>`;
    s += `<path d="M${pt(U[0][1])}L${pt(along(...U[0], ul))}L${pt(along(...U[1], ul))}L${pt(U[1][1])}Z" ${paint('fill', 'umb')}/>`;
    if (o.rays) {
      for (const [A, B] of U) { const E = along(A, B, ul); s += `<line x1="${f(A[0])}" y1="${f(A[1])}" x2="${f(E[0])}" y2="${f(E[1])}" ${stroke('light', 1.1)}/>`; }
      for (const [A, B] of Pn) { const E = along(A, B, len); s += `<line x1="${f(A[0])}" y1="${f(A[1])}" x2="${f(E[0])}" y2="${f(E[1])}" ${stroke('sight', 1)}/>`; }
    }
    return s;
  };

  // ---------- people, instruments, the ground
  /** A person standing at (x, y) (the feet), h tall, upright along screen angle `up` (default 90). */
  K.observer = (x, y, o = {}) => {
    const h = o.h || 26, a = (o.up == null ? 90 : o.up) - 90, k = h / 26;
    return `<g transform="translate(${f(x)},${f(y)}) rotate(${f(-a)}) scale(${f2(k)})" ${o.faint ? 'opacity="0.45"' : ''}>` +
      `<path d="M-5,0L0,-10L5,0M0,-10V-19M-6,-15H6" fill="none" ${paint('stroke', o.color || 'ink')} stroke-width="${f(2 / k)}" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<circle cx="0" cy="-22.5" r="3.6" ${paint('fill', o.color || 'ink')}/></g>`;
  };
  /** A small telescope on a tripod at (x, y), h tall, its tube at altitude alt (degrees) facing right (face: -1 for left); color as in label. */
  K.telescope = (x, y, o = {}) => {
    const h = o.h || 26, k = h / 26, alt = o.alt == null ? 35 : o.alt, face = o.face || 1;
    return `<g transform="translate(${f(x)},${f(y)}) scale(${f2(face * k)},${f2(k)})" ${paint('stroke', o.color || 'ink')} stroke-linecap="round" stroke-linejoin="round" fill="none">` +
      `<path d="M0,-14L-7,0M0,-14L7,0M0,-14V0" stroke-width="1.4"/>` +
      `<g transform="translate(0,-15) rotate(${f(-alt)})"><rect x="-9" y="-3" width="22" height="6" rx="1.5" ${paint('fill', 'paper')} stroke-width="1.6"/><path d="M13,-4V4" stroke-width="2.2"/></g></g>`;
  };
  /** A place marker (a city, an observer's spot): a red dot with a white ring. r default 4.5. */
  K.marker = (x, y, r = 4.5) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#e2452c" stroke="#fff" stroke-width="${f(Math.max(1, r * 0.4))}"/>`;
  /** Flat ground below y from x0 to x1 (depth below), a horizon line, and optionally a sky above it ('night' or 'day', to `top`). */
  K.horizon = (x0, x1, y, o = {}) => {
    const depth = o.depth == null ? 40 : o.depth;
    let s = '';
    if (o.sky) {
      const gid = id('sky'), top = o.top == null ? y - 160 : o.top, c = o.sky === 'day' ? ['#7fb6ec', '#d4e8f7'] : ['#071021', '#1c2f4f'];
      s += `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs>` +
        `<rect x="${f(x0)}" y="${f(top)}" width="${f(x1 - x0)}" height="${f(y - top)}" fill="url(#${gid})"/>`;
    }
    s += `<rect x="${f(x0)}" y="${f(y)}" width="${f(x1 - x0)}" height="${f(depth)}" fill="#4a5a40"/>`;
    s += `<line x1="${f(x0)}" y1="${f(y)}" x2="${f(x1)}" y2="${f(y)}" stroke="#2f3a29" stroke-width="2"/>`;
    return s;
  };

  // ---------- text
  const SIZES = { xs: [12, 500], sm: [13.5, 500], md: [15, 600], lg: [17, 600] };
  /** A label. o: { size: 'xs'|'sm'|'md'|'lg' (or a number for a tag on a small body), anchor: 'start'|'middle'|'end', color: 'ink'|'muted'|'key'|'light'|'onsky'|'white'|css,
   *  halo: true (a paper-coloured outline so it reads across lines; 'dark' for light text on a body or a dark panel; a colour; false: none), italic, weight }.
   *  Default colour: ink for md and lg, muted for sm and xs. The text is escaped except for entities and tspans you pass. */
  K.label = (x, y, t, o = {}) => {
    const [sz, wt] = typeof o.size === 'number' ? [o.size, 600] : SIZES[o.size || 'md'] || SIZES.md, c = o.color || (o.size === 'sm' || o.size === 'xs' ? 'muted' : 'ink');
    const fill = DATA.palette[c] ? col(c) : c, fb = DATA.palette[c] ? DATA.palette[c][1] : c;
    const hc = o.halo === 'dark' ? 'rgba(5,10,20,0.75)' : typeof o.halo === 'string' ? o.halo : col('paper');
    const halo = o.halo === false ? '' : `;paint-order:stroke;stroke:${hc};stroke-width:3.5px;stroke-linejoin:round`;
    const body = /<tspan/.test(t) ? t : esc(t);
    return `<text x="${f(x)}" y="${f(y)}"${(o.anchor || 'start') !== 'start' ? ` text-anchor="${o.anchor}"` : ''} font-family="Source Sans 3, system-ui, sans-serif" font-size="${sz}" font-weight="${o.weight || wt}"${o.italic ? ' font-style="italic"' : ''} fill="${fb}" ` +
      `style="font-family:var(--sans,'Source Sans 3',system-ui,sans-serif);fill:${fill}${halo}">${body}</text>`;
  };
  /** A leader line from a label (x1, y1) to the thing (x2, y2), with a small dot on the thing. */
  K.leader = (x1, y1, x2, y2, o = {}) => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" ${stroke('faint', 0.9)}/>` +
    (o.dot === false ? '' : `<circle cx="${f(x2)}" cy="${f(y2)}" r="1.8" ${paint('fill', 'muted')}/>`);
  /** The small corner note (bottom right): what is exaggerated, and "not to scale" when that is true. */
  K.note = (w, h, t) => K.label(w - 10, h - 10, t, { size: 'sm', anchor: 'end' });
  /** A whole static figure: <svg class="fig"> with its title and description (ids from the prefix). */
  K.svg = (w, h, title, desc, inner) => `<svg class="fig" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="${P}-t ${P}-d"><title id="${P}-t">${esc(title)}</title><desc id="${P}-d">${esc(desc)}</desc>\n${inner}\n</svg>`;
  return K;
}

/** Star colour by temperature (kelvin), from a short table (blackbody colours, slightly saturated so they read on paper). */
export function starColour(T) {
  const tab = [[2500, [255, 120, 50]], [3500, [255, 160, 90]], [4500, [255, 196, 120]], [5800, [255, 222, 140]], [7500, [250, 246, 230]], [10000, [180, 202, 255]], [20000, [140, 170, 255]], [40000, [120, 150, 255]]];
  if (T <= tab[0][0]) return rgb(tab[0][1]);
  for (let i = 1; i < tab.length; i++) if (T <= tab[i][0]) {
    const [t0, c0] = tab[i - 1], [t1, c1] = tab[i], k = (T - t0) / (t1 - t0);
    return rgb(c0.map((c, j) => c + (c1[j] - c) * k));
  }
  return rgb(tab[tab.length - 1][1]);
}
function rgb(c) { return '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''); }

export { DATA };
