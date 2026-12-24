# Segunda revisión a mano (diciembre de 2026): épocas afinadas, títulos con varias épocas y series.
# Formato de lugares: (nombre, latitud, longitud). Años a. C. en negativo (-44 = 44 a. C.).

# Lugares que se repiten
NY = ('Nueva York', 40.71, -74.01); LONDRES = ('Londres', 51.51, -0.13); PARIS = ('París', 48.86, 2.35)
ROMA = ('Roma', 41.89, 12.49); MADRID = ('Madrid', 40.42, -3.70); LA = ('Los Ángeles', 34.05, -118.24)
HILL = ('Hill Valley (California)', 34.0, -118.0); BERLIN = ('Berlín', 52.52, 13.40)

# Correcciones de época y lugar: id -> (desde, hasta, etiqueta, lugares o None para dejar los de Wikidata)
CORR2 = {
    13: (1951, 1982, 'De los cincuenta a los ochenta', [('Alabama', 32.8, -86.8), ('Vietnam', 16.0, 107.8), ('Washington D. C.', 38.89, -77.04)]),
    238: (1945, 1955, 'Posguerra', [NY, ('Corleone (Sicilia)', 37.81, 13.30), ('Las Vegas', 36.17, -115.14)]),
    278: (1947, 1966, '', [('Penal de Shawshank (Maine)', 44.3, -69.8)]),
    105: (1955, 1955, '', [HILL]),
    424: (1939, 1945, 'Segunda Guerra Mundial', [('Cracovia', 50.06, 19.94), ('Płaszów', 50.03, 19.97), ('Brněnec (Brünnlitz)', 49.63, 16.52)]),
    671: (1991, 1992, '', None), 770: (1861, 1873, 'Guerra de Secesión y Reconstrucción', [('Atlanta', 33.75, -84.39), ('Tara (Georgia)', 33.5, -84.3)]),
    429: (1862, 1862, 'Guerra de Secesión', None), 453: (1947, 1978, '', [('Princeton', 40.35, -74.66)]),
    240: (1958, 1959, '', [('Lago Tahoe', 39.10, -120.04), ('La Habana', 23.11, -82.37)]),
    142: (1963, 1983, '', None), 10198: (1926, 1926, 'Años veinte', None),
    637: (1939, 1945, 'Segunda Guerra Mundial', None), 16869: (1941, 1944, 'Francia ocupada', [PARIS, ('Francia', 46.6, 2.5)]),
    497: (1935, 1935, 'Gran Depresión', None), 6977: (1980, 1980, '', None), 76203: (1841, 1853, 'Esclavitud en EE. UU.', None),
    1124: (1890, 1899, 'Época victoriana', None), 106646: (1987, 1998, '', [NY]), 826: (1943, 1943, 'Segunda Guerra Mundial', None),
    564: (1926, 1926, '', [('Hamunaptra (Egipto)', 25.7, 32.6), ('El Cairo', 30.04, 31.24)]),
    15121: (1938, 1938, 'Anschluss', None), 783: (1893, 1948, '', [('Pietermaritzburg', -29.60, 30.38), ('Nueva Delhi', 28.61, 77.21)]),
    466272: (1969, 1969, '', [LA]), 3131: (1846, 1863, '', [('Five Points (Nueva York)', 40.715, -74.0)]),
    598: (1960, 1981, '', None), 68734: (1979, 1980, 'Crisis de los rehenes', [('Teherán', 35.69, 51.39)]),
    63: (2035, 2035, '', [('Filadelfia', 39.95, -75.17)]),
    2567: (1927, 1947, '', None), 266856: (1963, 1988, '', [('Cambridge', 52.21, 0.12)]),
    33: (1880, 1881, 'Viejo Oeste', [('Big Whiskey (Wyoming)', 43.0, -107.5), ('Kansas', 38.5, -98.0)]),
    59436: (1920, 1929, 'Los felices veinte', [PARIS]),
    299537: (1995, 1995, '', [('California', 34.4, -117.5)]),
    49538: (1962, 1962, 'Crisis de los misiles', [('Miami', 25.76, -80.19), ('Cuba', 22.0, -79.5)]),
    4922: (1918, 1980, '', [('Nueva Orleans', 29.95, -90.07), ('Múrmansk', 68.97, 33.08)]),
    11778: (1967, 1975, 'Guerra de Vietnam', [('Pensilvania', 40.4, -79.9), ('Vietnam', 10.8, 106.7)]),
    424694: (1970, 1985, '', [LONDRES, ('Estadio de Wembley', 51.556, -0.28)]),
    18: (2263, 2263, '', [NY]), 8844: (1969, 1969, '', [('Brantford (Nuevo Hampshire)', 43.0, -71.5)]),
    606: (1913, 1931, '', None), 311: (1918, 1933, 'Ley seca', [('Brooklyn', 40.68, -73.94)]),
    907: (1905, 1922, 'Revolución rusa', [('Moscú', 55.76, 37.62), ('Urales', 58.0, 60.0)]),
    9443: (1919, 1924, '', [('Cambridge', 52.21, 0.12), PARIS]), 11426: (1941, 1941, 'Pearl Harbor', None),
    612: (1972, 1973, '', None), 13475: (2258, 2258, '', None), 7345: (1898, 1927, '', None),
    64682: (1922, 1922, 'Los felices veinte', [('Long Island', 40.8, -73.6), NY]), 1578: (1941, 1964, '', None),
    324786: (1945, 1945, 'Batalla de Okinawa', [('Okinawa', 26.5, 127.9)]),
    376867: (1985, 2005, '', [('Liberty City (Miami)', 25.83, -80.22), ('Atlanta', 33.75, -84.39)]),
    8055: (1958, 1966, 'Posguerra alemana', [('Alemania Occidental', 51.0, 9.0)]),
    54138: (2259, 2259, '', None), 11202: (1943, 1945, 'Segunda Guerra Mundial', [('Túnez', 36.8, 10.18), ('Sicilia', 37.5, 14.0), ('Francia', 48.5, 4.0)]),
    13885: (1846, 1846, 'Época victoriana', None), 872: (1927, 1928, 'Llega el cine sonoro', None),
    676: (1941, 1942, 'Segunda Guerra Mundial', [('Pearl Harbor', 21.35, -157.97), ('Tokio', 35.68, 139.69)]),
    1735: (1946, 1946, '', [('Shanghái', 31.23, 121.47), ('China', 35.0, 105.0)]),
    6114: (1897, 1897, 'Época victoriana', None), 628: (1791, 1870, '', [('Nueva Orleans', 29.95, -90.07), PARIS]),
    44264: (1878, 1878, 'Viejo Oeste', [('Fort Smith (Arkansas)', 35.39, -94.40)]), 4347: (1935, 1940, '', None),
    138843: (1971, 1971, '', [('Harrisville (Rhode Island)', 41.97, -71.67)]), 152532: (1985, 1985, '', None),
    11322: (1933, 1934, 'Gran Depresión', None), 576: (1913, 1913, 'Revolución mexicana', None), 9277: (1936, 1936, 'Gran Depresión', None),
    595: (1933, 1935, 'Gran Depresión', [('Maycomb (Alabama)', 31.5, -87.3)]), 475: (1931, 1934, 'Gran Depresión', [('Texas', 32.8, -96.8)]),
    515001: (1944, 1945, 'Segunda Guerra Mundial', None), 403: (1948, 1973, '', None),
    853: (1942, 1943, 'Batalla de Stalingrado', [('Stalingrado', 48.71, 44.51)]),
    4982: (1968, 1976, '', [('Harlem (Nueva York)', 40.81, -73.95), ('Tailandia', 13.75, 100.5)]),
    2253: (1944, 1944, 'Atentado contra Hitler', [BERLIN]), 398978: (1954, 1975, '', None),
    713: (1850, 1850, '', None), 1251: (1945, 1945, 'Batalla de Iwo Jima', None),
    6844: (-1300, -1300, 'Antiguo Egipto', [('Menfis (Egipto)', 29.85, 31.25), ('Monte Sinaí', 28.54, 33.97)]),
    335977: (1969, 1969, 'Llegada a la Luna', [NY, ('Tánger', 35.76, -5.83), ('Sicilia', 37.08, 15.29)]),
    82695: (1815, 1832, '', None), 42861: (1889, 1889, '', None), 387: (1941, 1941, 'Batalla del Atlántico', None),
    152: (2273, 2273, '', None), 3114: (1868, 1873, 'Viejo Oeste', None), 399404: (1940, 1940, 'Segunda Guerra Mundial', None),
    1213: (1958, 1958, '', None), 45317: (1993, 2000, '', [('Lowell (Massachusetts)', 42.63, -71.32)]),
    154: (2285, 2285, '', None), 11878: (1860, 1860, 'Período Edo', None), 10784: (1931, 1931, 'República de Weimar', None),
    11820: (1953, 1953, '', [('Wellesley (Massachusetts)', 42.30, -71.29)]), 400650: (1935, 1935, 'Gran Depresión', None),
    235: (1959, 1959, '', [('Oregón', 44.0, -123.0)]), 2899: (-50, -50, 'Antiguo Egipto', [('Alejandría', 31.2, 29.92)]),
    11831: (1839, 1839, '', None), 381284: (1961, 1962, 'Carrera espacial', [('Hampton (Virginia)', 37.03, -76.35), ('Cabo Cañaveral', 28.39, -80.6)]),
    5925: (1943, 1944, 'Segunda Guerra Mundial', None), 62: (2001, 2001, '', []),
}
# Fuera: películas que pasan en su presente y Wikidata las coloca por un prólogo o un recuerdo
DROP2 = {36657, 710, 363088, 948, 497698, 2300, 76492, 207703, 1903, 1487, 1927, 290859, 4488, 587, 1054867, 379686, 98566, 8769, 132232, 5528, 8885, 456740, 565028, 29987, 516632, 27936, 54318, 15762, 16405, 1272837, 11423}
# Lugares fuera de la Tierra cuando Wikidata no los da
FUERA2 = {62: ['La Luna', 'Júpiter']}

# Títulos que pasan en varias épocas: id -> [(desde, hasta, lugares, etiqueta)]
OTRAS = {
    105: [(1985, 1985, [HILL], '')],
    165: [(1985, 1985, [HILL], ''), (1955, 1955, [HILL], '')],
    196: [(1955, 1955, [HILL], ''), (1985, 1985, [HILL], '')],
    280: [(2029, 2029, [LA], 'La guerra contra las máquinas')],
    240: [(1901, 1925, [('Corleone (Sicilia)', 37.81, 13.30), ('Isla Ellis', 40.70, -74.04), ('Little Italy (Nueva York)', 40.72, -73.997)], 'La juventud de Vito')],
    564: [(-1290, -1290, [('Tebas (Egipto)', 25.70, 32.64)], 'Antiguo Egipto')],
    89: [(1912, 1912, [('Utah', 38.5, -110.0)], '')],
    63: [(1990, 1996, [('Baltimore', 39.29, -76.61), ('Filadelfia', 39.95, -75.17)], '')],
    59436: [(1890, 1890, [('Maxim\'s (París)', 48.868, 2.322)], 'Belle Époque')],
    18: [(1914, 1914, [('Egipto', 26.0, 30.0)], '')],
    311: [(1968, 1968, [NY], '')],
    1735: [(-210, -210, [('China', 34.38, 109.27)], 'Dinastía Qin')],
    6114: [(1462, 1462, [('Transilvania', 46.0, 24.5)], '')],
    335977: [(-212, -212, [('Siracusa', 37.07, 15.29)], 'Sitio de Siracusa'), (1944, 1944, [('Alpes franceses', 45.5, 6.5)], 'Segunda Guerra Mundial')],
    83542: [(1936, 1936, [('Edimburgo', 55.95, -3.19), ('Cambridge', 52.21, 0.12)], ''), (1973, 1973, [('San Francisco', 37.77, -122.42)], ''),
            (2012, 2012, [LONDRES], ''), (2144, 2144, [('Neo Seúl', 37.57, 126.98)], ''), (2321, 2321, [('Hawái', 19.6, -155.5)], '')],
    8844: [(1869, 1869, [('Brantford (Nuevo Hampshire)', 43.0, -71.5)], '')],
}

# Series: id de TMDB (serie) -> (título, año de estreno, desde, hasta, etiqueta, lugares, importancia aprox.)
# El id se ha comprobado en Wikidata (propiedad P4983). La importancia son sus enlaces de Wikipedia.
SERIES = {
    1891: ('Roma', 2005, -52, -31, 'Final de la República romana', [ROMA, ('Alejandría', 31.2, 29.92)], 43),
    44217: ('Vikingos', 2013, 793, 878, 'Era vikinga', [('Kattegat (Noruega)', 60.4, 5.3), ('Lindisfarne', 55.67, -1.80), ('Wessex', 51.06, -1.31), PARIS], 54),
    65494: ('The Crown', 2016, 1947, 2005, 'Reinado de Isabel II', [('Palacio de Buckingham', 51.50, -0.14)], 57),
    87108: ('Chernóbil', 2019, 1986, 1988, 'Accidente nuclear de Chernóbil', [('Prípiat', 51.40, 30.05)], 59),
    4613: ('Hermanos de sangre', 2001, 1942, 1945, 'Segunda Guerra Mundial', [('Normandía', 49.4, -1.2), ('Bastoña', 50.0, 5.72), ('Berchtesgaden', 47.63, 13.0)], 55),
    16997: ('The Pacific', 2010, 1942, 1945, 'Guerra del Pacífico', [('Guadalcanal', -9.6, 160.15), ('Peleliu', 7.0, 134.25), ('Okinawa', 26.5, 127.9)], 43),
    46518: ('Los amos del aire', 2024, 1943, 1945, 'Segunda Guerra Mundial', [('Thorpe Abbotts (Inglaterra)', 52.38, 1.22), ('Alemania', 51.0, 10.0)], 29),
    60574: ('Peaky Blinders', 2013, 1919, 1934, 'Entreguerras', [('Birmingham', 52.48, -1.89), LONDRES], 64),
    33907: ('Downton Abbey', 2010, 1912, 1926, 'Época eduardiana', [('Yorkshire', 54.0, -1.5)], 54),
    1104: ('Mad Men', 2007, 1960, 1970, 'Años sesenta', [('Madison Avenue (Nueva York)', 40.76, -73.97)], 52),
    1621: ('Boardwalk Empire', 2010, 1920, 1931, 'Ley seca', [('Atlantic City', 39.36, -74.42)], 43),
    42276: ('Isabel', 2012, 1461, 1504, 'Reyes Católicos', [('Segovia', 40.95, -4.12), ('Granada', 37.18, -3.60)], 15),
    63351: ('Narcos', 2015, 1975, 1993, 'Cártel de Medellín', [('Medellín', 6.24, -75.58), ('Cali', 3.45, -76.53)], 52),
    80968: ('Narcos: México', 2018, 1980, 1990, 'Cártel de Guadalajara', [('Guadalajara', 20.67, -103.35)], 25),
    63333: ('El último reino', 2015, 872, 920, 'Inglaterra anglosajona', [('Wessex', 51.06, -1.31), ('Bebbanburg', 55.61, -1.71)], 29),
    2942: ('Los Tudor', 2007, 1518, 1547, 'Reinado de Enrique VIII', [LONDRES], 42),
    33025: ('Los Borgia', 2011, 1492, 1503, 'Renacimiento', [('Vaticano', 41.90, 12.45)], 34),
    126308: ('Shōgun', 2024, 1600, 1600, 'Japón feudal', [('Osaka', 34.69, 135.50)], 36),
    56570: ('Outlander', 2014, 1743, 1746, 'Levantamiento jacobita', [('Inverness', 57.48, -4.22)], 40),
    66732: ('Stranger Things', 2016, 1983, 1987, 'Años ochenta', [('Hawkins (Indiana)', 39.77, -86.16)], 78),
    70523: ('Dark', 2017, 1986, 1986, '', [('Winden (Alemania)', 52.4, 13.0)], 47),
    67744: ('Mindhunter', 2017, 1977, 1980, '', [('Quantico (Virginia)', 38.52, -77.29)], 39),
    46533: ('The Americans', 2013, 1981, 1987, 'Guerra Fría', [('Washington D. C.', 38.89, -77.04)], 38),
    66980: ('Babylon Berlin', 2017, 1929, 1931, 'República de Weimar', [BERLIN], 27),
    87739: ('Gambito de dama', 2020, 1957, 1968, '', [('Lexington (Kentucky)', 38.04, -84.50), ('Moscú', 55.76, 37.62), PARIS], 51),
    7897: ('Cuéntame cómo pasó', 2001, 1968, 1991, 'Del tardofranquismo a la democracia', [MADRID], 14),
    71225: ('Las chicas del cable', 2017, 1928, 1939, '', [MADRID], 25),
    47990: ('Gran Hotel', 2011, 1905, 1906, '', [('Cantabria', 43.47, -3.80)], 23),
    63485: ('El tiempo entre costuras', 2013, 1936, 1941, '', [('Tetuán', 35.57, -5.37), MADRID], 10),
    94536: ('Hernán', 2019, 1519, 1521, 'Conquista de México', [('Tenochtitlan', 19.43, -99.13), ('Veracruz', 19.17, -96.13)], 8),
    63756: ('Carlos, rey emperador', 2015, 1517, 1558, 'Reinado de Carlos I', [('Valladolid', 41.65, -4.72), ('Yuste', 40.10, -5.74)], 10),
    76303: ('La peste', 2018, 1597, 1599, 'Siglo de Oro', [('Sevilla', 37.39, -5.99)], 8),
    83256: ('Arde Madrid', 2018, 1961, 1962, 'Franquismo', [MADRID], 8),
    88239: ('Alta mar', 2019, 1946, 1947, 'Posguerra', [('Océano Atlántico', 35.0, -40.0)], 12),
    72613: ('La catedral del mar', 2018, 1320, 1348, 'Edad Media', [('Barcelona', 41.38, 2.18)], 9),
    77555: ('Fariña', 2018, 1981, 1990, 'Narcotráfico en Galicia', [('Vilanova de Arousa', 42.56, -8.83)], 9),
    91239: ('Los Bridgerton', 2020, 1813, 1815, 'Regencia', [LONDRES], 39),
    196454: ('La reina Carlota', 2023, 1761, 1761, 'Época georgiana', [LONDRES], 24),
    67419: ('Victoria', 2016, 1837, 1848, 'Época victoriana', [LONDRES], 23),
    64353: ('Versailles', 2015, 1667, 1682, 'Reinado de Luis XIV', [('Versalles', 48.80, 2.12)], 16),
    47665: ('Black Sails', 2014, 1715, 1721, 'Edad de oro de la piratería', [('Nassau', 25.06, -77.34)], 33),
    60699: ('Marco Polo', 2014, 1271, 1281, 'Imperio mongol', [('Janbalic (Pekín)', 39.90, 116.40)], 33),
    46296: ('Spartacus', 2010, -73, -71, 'Tercera guerra servil', [('Capua', 41.08, 14.25)], 31),
    93785: ('Bárbaros', 2020, 9, 9, 'Batalla de Teutoburgo', [('Bosque de Teutoburgo', 52.40, 8.13)], 17),
    33234: ('Los pilares de la Tierra', 2010, 1120, 1174, 'La Anarquía inglesa', [('Kingsbridge (Inglaterra)', 51.2, -1.8)], 21),
    73467: ('Godless', 2017, 1884, 1884, 'Viejo Oeste', [('Nuevo México', 34.5, -106.0)], 19),
    118357: ('1883', 2021, 1883, 1883, 'Viejo Oeste', [('Texas', 31.0, -97.0), ('Montana', 46.9, -110.4)], 18),
    157744: ('1923', 2022, 1923, 1923, '', [('Montana', 46.9, -110.4)], 17),
    1406: ('Deadwood', 2004, 1876, 1877, 'Viejo Oeste', [('Deadwood (Dakota del Sur)', 44.38, -103.73)], 29),
    1401: ('Hell on Wheels', 2011, 1865, 1869, 'Ferrocarril transcontinental', [('Nebraska', 41.5, -99.8)], 24),
    15114: ('John Adams', 2008, 1770, 1826, 'Independencia de EE. UU.', [('Boston', 42.36, -71.06), ('Filadelfia', 39.95, -75.17)], 22),
    61014: ('The Knick', 2014, 1900, 1901, '', [NY], 25),
    46930: ('Ripper Street', 2012, 1889, 1897, 'Época victoriana', [('Whitechapel (Londres)', 51.52, -0.06)], 18),
    65708: ('Taboo', 2017, 1814, 1814, 'Época georgiana', [LONDRES], 27),
    62084: ('Poldark', 2015, 1781, 1801, '', [('Cornualles', 50.3, -5.1)], 22),
    75191: ('The Terror', 2018, 1845, 1848, 'Expedición de Franklin', [('Isla del Rey Guillermo', 69.0, -97.5)], 28),
    13555: ('Raíces', 1977, 1750, 1870, 'Esclavitud en EE. UU.', [('Gambia', 13.45, -15.5), ('Virginia', 37.5, -78.8)], 29),
    57276: ('Turn: Washington\'s Spies', 2014, 1776, 1781, 'Guerra de Independencia de EE. UU.', [('Setauket (Nueva York)', 40.94, -73.11)], 15),
    57092: ('La reina blanca', 2013, 1464, 1485, 'Guerra de las Dos Rosas', [LONDRES], 24),
    48865: ('Reign', 2013, 1557, 1567, '', [('Francia', 47.5, 1.5), ('Escocia', 56.5, -4.0)], 31),
    83936: ('Das Boot', 2018, 1942, 1942, 'Batalla del Atlántico', [('La Rochelle', 46.16, -1.15)], 13),
    62681: ('Deutschland 83', 2015, 1983, 1983, 'Guerra Fría', [('Alemania Occidental', 50.73, 7.10), ('Alemania Oriental', 52.52, 13.40)], 22),
    52: ('That \'70s Show', 1998, 1976, 1979, 'Años setenta', [('Point Place (Wisconsin)', 43.0, -89.4)], 53),
    3845: ('Happy Days', 1974, 1955, 1965, 'Años cincuenta', [('Milwaukee', 43.04, -87.91)], 30),
    918: ('M*A*S*H', 1972, 1950, 1953, 'Guerra de Corea', [('Corea del Sur', 37.74, 127.05)], 38),
    1781: ('La casa de la pradera', 1974, 1870, 1884, '', [('Walnut Grove (Minnesota)', 44.22, -95.47)], 37),
    5487: ('Yo, Claudio', 1976, -24, 54, 'Imperio romano', [ROMA], 25),
}
# Series en el futuro: id -> (título, estreno, desde, hasta, etiqueta, lugares en la Tierra, lugares fuera, importancia)
SERIES_FUT = {
    2362: ('Los Supersónicos', 1962, 2062, 2062, '', [], ['Orbit City'], 37),
    615: ('Futurama', 1999, 3000, 3000, '', [('Nueva Nueva York', 40.71, -74.01)], [], 80),
    253: ('Star Trek', 1966, 2265, 2269, '', [], ['USS Enterprise'], 56),
    63639: ('The Expanse', 2015, 2350, 2350, '', [], ['Marte', 'Ceres'], 34),
    3137: ('Babylon 5', 1993, 2257, 2262, '', [], ['Estación Babylon 5'], 49),
    68421: ('Altered Carbon', 2018, 2384, 2384, '', [('Bay City (San Francisco)', 37.77, -122.42)], [], 36),
}
# Series con varias épocas
OTRAS_SERIES = {
    70523: [(2019, 2019, [('Winden (Alemania)', 52.4, 13.0)], ''), (1953, 1953, [('Winden (Alemania)', 52.4, 13.0)], ''), (1921, 1921, [('Winden (Alemania)', 52.4, 13.0)], ''),
            (1888, 1888, [('Winden (Alemania)', 52.4, 13.0)], ''), (2052, 2052, [('Winden (Alemania)', 52.4, 13.0)], '')],
    56570: [(1945, 1948, [('Inverness', 57.48, -4.22)], 'Posguerra')],
}
# Series de mundos imaginarios: mundo -> [(id, título)]
MUNDOS_SERIES = {
    'galaxia': [(82856, 'The Mandalorian'), (83867, 'Andor'), (92830, 'Obi-Wan Kenobi')],
    'tierra-media': [(84773, 'Los anillos de poder')],
    'arrakis': [(90228, 'Dune: La profecía')],
}
MUNDO_PONIENTE = ('poniente', 'Poniente', 'Donde se juega el juego de tronos', '#b45a3c', [(1399, 'Juego de tronos'), (94997, 'La casa del dragón')])

# Segunda tanda (puestos 330 a 680 en importancia)
CORR2.update({
    359724: (1963, 1966, '', [('Le Mans', 47.95, 0.21), LA]), 96721: (1976, 1976, '', [('Nürburgring', 50.33, 6.94), ('Circuito de Fuji', 35.37, 138.93)]),
    157: (2285, 2285, '', None), 8619: (1805, 1805, 'Guerras napoleónicas', None), 4147: (1931, 1931, 'Gran Depresión', None),
    2604: (1957, 1976, '', [('Massapequa (Nueva York)', 40.68, -73.47), ('Vietnam', 16.0, 107.8)]),
    167073: (1951, 1952, '', [('Brooklyn', 40.68, -73.94), ('Enniscorthy (Irlanda)', 52.50, -6.56)]), 446354: (1971, 1971, '', None),
    311324: (960, 1279, 'Dinastía Song', None), 220: (1917, 1917, '', [('Salinas (California)', 36.68, -121.66)]),
    789: (1945, 1945, 'Segunda Guerra Mundial', [('Checoslovaquia', 49.8, 15.5)]), 10590: (1965, 1965, 'Guerra de Vietnam', [('Valle de Ia Drang', 13.6, 107.7)]),
    334543: (1986, 1986, '', [('Khandwa', 21.82, 76.35), ('Calcuta', 22.57, 88.36)]), 172: (2287, 2287, '', None),
    3870: (1901, 1945, '', None), 25237: (1943, 1943, 'Segunda Guerra Mundial', [('Bielorrusia', 53.7, 27.9)]), 290: (1941, 1941, '', None),
    22954: (1995, 1995, 'Mundial de rugby', None), 174: (2293, 2293, '', None), 8290: (1942, 1942, 'Francia ocupada', None),
    82682: (1949, 1949, '', None), 11499: (1977, 1977, '', None), 9366: (1978, 1978, '', None),
    549509: (1947, 1960, '', None), 9549: (1947, 1963, 'Carrera espacial', None), 25188: (1951, 1951, '', None), 49517: (1973, 1973, 'Guerra Fría', None),
    4192: (1937, 1937, '', None), 12335: (1940, 1940, 'Segunda Guerra Mundial', None), 11519: (1941, 1941, 'Segunda Guerra Mundial', None),
    11165: (1941, 1941, 'Pearl Harbor', [('Pearl Harbor', 21.35, -157.97), ('Tokio', 35.68, 139.69)]), 10911: (1943, 1943, 'Segunda Guerra Mundial', None),
    8665: (1961, 1961, 'Guerra Fría', None), 193: (2371, 2371, '', None), 18254: (1915, 1920, 'Revolución rusa', [NY, ('Petrogrado', 59.94, 30.31)]),
    171274: (1970, 1970, '', None), 659: (1924, 1945, '', None), 5279: (1932, 1932, '', None), 402897: (1953, 1953, 'Muerte de Stalin', None),
    273895: (1965, 1965, 'Marchas de Selma', None), 858024: (1580, 1596, 'Época isabelina', None), 505026: (1937, 1937, '', None),
    270487: (1951, 1951, '', None), 11423: (1986, 1987, '', [('Hwaseong', 37.20, 126.83)]), 9833: (1870, 1870, '', [PARIS]),
    376866: (1963, 1963, '', None), 310131: (1630, 1630, 'Nueva Inglaterra colonial', None), 369885: (1942, 1942, 'Segunda Guerra Mundial', None),
    5055: (1945, 1945, '', None), 11934: (1958, 1958, '', None), 661539: (1961, 1965, '', None), 9703: (476, 476, 'Caída del Imperio romano', [ROMA, ('Britania', 52.0, -1.5)]),
    909: (1903, 1904, '', None), 11973: (1962, 1962, 'Crisis de los misiles', None), 446791: (1973, 1973, '', None),
    906126: (1972, 1972, 'Tragedia de los Andes', [('Cordillera de los Andes', -34.77, -70.29)]), 423899: (1887, 1901, 'Época victoriana', None),
    12783: (1774, 1797, 'Época georgiana', [LONDRES, ('Bath', 51.38, -2.36)]), 11575: (1908, 1908, '', None),
    522162: (1941, 1942, 'Guerra del Pacífico', [('Atolón de Midway', 28.21, -177.38)]), 132363: (1926, 1986, '', [('Washington D. C.', 38.89, -77.04)]),
    3683: (1945, 1945, 'Batalla de Iwo Jima', [('Iwo Jima', 24.78, 141.32)]),
})
DROP2 |= {9427, 2698, 12163, 981, 26022, 9339, 5544, 14306, 15849, 3087, 58224, 10518}
OTRAS.update({
    59967: [(2074, 2074, [('Shanghái', 31.23, 121.47)], '')],
    334543: [(2008, 2012, [('Melbourne', -37.81, 144.96), ('Khandwa', 21.82, 76.35)], '')],
    121856: [(2016, 2016, [('Madrid', 40.42, -3.70)], '')],
})

# Películas conocidas que faltaban: id -> (desde, hasta, etiqueta, lugares, título, estreno, importancia)
ADD3 = {
    128: (1336, 1573, 'Período Muromachi', [('Japón', 35.5, 136.0)], 'La princesa Mononoke', 1997, 73),
    10528: (1890, 1890, 'Época victoriana', [LONDRES], 'Sherlock Holmes', 2009, 67),
    58574: (1891, 1891, 'Época victoriana', [LONDRES, PARIS, ('Cataratas de Reichenbach', 46.71, 8.18)], 'Sherlock Holmes: Juego de sombras', 2011, 63),
    1372: (1999, 1999, 'Guerra civil de Sierra Leona', [('Sierra Leona', 8.48, -13.23)], 'Diamante de sangre', 2006, 64),
    120467: (1932, 1932, 'Entreguerras', [('Zubrowka (Europa central)', 51.15, 14.99)], 'El gran hotel Budapest', 2014, 62),
    12477: (1945, 1945, 'Segunda Guerra Mundial', [('Kobe', 34.69, 135.20)], 'La tumba de las luciérnagas', 1988, 57),
    7857: (1930, 1939, 'Italia fascista', [('Rímini', 44.06, 12.57)], 'Amarcord', 1973, 57),
    11216: (1944, 1954, 'Posguerra italiana', [('Sicilia', 37.68, 13.38)], 'Cinema Paradiso', 1988, 56),
    426426: (1970, 1971, '', [('Colonia Roma (Ciudad de México)', 19.42, -99.16)], 'Roma', 2018, 53),
    149870: (1918, 1945, '', [('Nagoya', 35.18, 136.91), ('Tokio', 35.68, 139.69)], 'El viento se levanta', 2013, 52),
    579974: (1920, 1920, 'India británica', [('Delhi', 28.65, 77.23)], 'RRR', 2022, 45),
    753342: (1793, 1815, 'Revolución y guerras napoleónicas', [PARIS, ('Austerlitz', 49.13, 16.76), ('Waterloo', 50.68, 4.41)], 'Napoleón', 2023, 45),
    11010: (1952, 1952, '', [('Isla del sur de Italia', 40.76, 14.02)], 'El cartero (y Pablo Neruda)', 1994, 45),
    3084: (1771, 1801, '', [('Yorkshire', 53.85, -1.95)], 'Cumbres borrascosas', 1939, 44),
    625: (1973, 1979, 'Jemeres rojos', [('Phnom Penh', 11.56, 104.92)], 'Los gritos del silencio', 1984, 42),
    768: (1888, 1888, 'Época victoriana', [('Whitechapel (Londres)', 51.52, -0.06)], 'Desde el infierno', 2001, 39),
    1883: (1925, 1965, '', [('Harlem (Nueva York)', 40.81, -73.95), ('Boston', 42.36, -71.06)], 'Malcolm X', 1992, 37),
    11706: (1805, 1812, 'Guerras napoleónicas', [('Moscú', 55.76, 37.62)], 'Guerra y paz', 1956, 36),
    10997: (1924, 1977, '', [('Pekín', 39.90, 116.40)], 'Adiós a mi concubina', 1993, 36),
    50512: (1874, 1876, '', [('San Petersburgo', 59.94, 30.31)], 'Anna Karenina', 1997, 34),
    38171: (1928, 1928, '', [PARIS, ('Copenhague', 55.68, 12.57)], 'Anastasia', 1956, 32),
    4495: (1940, 1940, 'Posguerra española', [('Hoyuelos (Segovia)', 41.08, -4.12)], 'El espíritu de la colmena', 1973, 31),
    43902: (-48, -30, 'Antiguo Egipto', [('Alejandría', 31.2, 29.92), ROMA], 'Cleopatra', 1934, 31),
    16535: (1912, 1912, '', [('Océano Atlántico Norte', 41.73, -49.95)], 'El hundimiento del Titanic', 1953, 28),
    257: (1830, 1838, '', [LONDRES], 'Oliver Twist', 2005, 28),
    37861: (1000, 1000, 'Era vikinga', [('Escocia', 57.0, -5.0)], 'Valhalla Rising', 2009, 22),
    58857: (1844, 1844, 'Período Edo', [('Japón', 35.5, 137.0)], '13 asesinos', 2010, 22),
    58097: (1936, 1936, 'Guerra civil española', [('Barcelona', 41.38, 2.18)], 'Libertarias', 1996, 21),
    57521: (1940, 1949, 'Posguerra española', [('Cataluña', 41.9, 2.2)], 'Pa negre', 2010, 21),
    769: (1955, 1980, '', [('Queens (Nueva York)', 40.73, -73.79)], 'Uno de los nuestros', 1990, 73),
    74643: (1927, 1932, 'Llega el cine sonoro', [LA], 'The Artist', 2011, 73),
    399055: (1962, 1962, 'Guerra Fría', [('Baltimore', 39.29, -76.61)], 'La forma del agua', 2017, 71),
    44826: (1931, 1931, '', [('Estación de Montparnasse (París)', 48.84, 2.32)], 'La invención de Hugo', 2011, 63),
    1632: (1964, 1964, 'Derechos civiles', [('Misisipi', 32.7, -89.7)], 'Arde Mississippi', 1988, 50),
    50014: (1963, 1963, 'Derechos civiles', [('Jackson (Misisipi)', 32.30, -90.18)], 'Criadas y señoras', 2011, 59),
    10637: (1971, 1971, '', [('Alexandria (Virginia)', 38.80, -77.05)], 'Titanes: Hicieron historia', 2000, 33),
    9746: (1937, 1959, '', [('Lhasa', 29.65, 91.17)], 'Kundun', 1997, 32),
    556678: (1814, 1815, 'Regencia', [('Surrey', 51.25, -0.45)], 'Emma.', 2020, 31),
    27605: (1939, 1939, 'Posguerra española', [MADRID], 'Las 13 rosas', 2007, 13),
    542928: (1936, 1969, 'Guerra civil y franquismo', [('Andalucía', 37.0, -4.5)], 'La trinchera infinita', 2019, 10),
    75877: (1960, 1969, 'Franquismo', [('Extremadura', 38.9, -6.3)], 'Los santos inocentes', 1984, 11),
    421560: (1836, 1861, '', [('Altzo (Guipúzcoa)', 43.10, -2.08)], 'Handia', 2017, 15),
    56810: (1940, 1940, 'Posguerra española', [('Ourense', 42.34, -7.86)], 'Los girasoles ciegos', 2008, 13),
    71799: (1938, 1938, 'Guerra civil española', [('Aragón', 41.6, -0.9)], 'La vaquilla', 1985, 12),
    82265: (1936, 1939, 'Guerra civil española', [MADRID], 'Las bicicletas son para el verano', 1984, 7),
    655187: (1609, 1609, 'Caza de brujas', [('Labort (País Vasco)', 43.40, -1.50)], 'Akelarre', 2020, 12),
    48573: (1588, 1588, 'Siglo de Oro', [MADRID], 'Lope', 2010, 10),
    79745: (1940, 1940, 'Posguerra española', [MADRID], 'La voz dormida', 2011, 11),
    85434: (1943, 1943, 'División Azul', [('Frente del Vóljov (Rusia)', 59.0, 31.5)], 'Silencio en la nieve', 2011, 6),
    236735: (1980, 1980, 'Transición', [('Marismas del Guadalquivir', 36.9, -6.2)], 'La isla mínima', 2014, 19),
    41806: (1938, 1938, 'Guerra civil española', [('Belchite (Aragón)', 41.30, -0.75)], '¡Ay, Carmela!', 1990, 22),
    542921: (1936, 1936, 'Guerra civil española', [('Salamanca', 40.97, -5.66)], 'Mientras dure la guerra', 2019, 16),
    403357: (1898, 1899, 'Sitio de Baler', [('Baler (Filipinas)', 15.76, 121.56)], '1898. Los últimos de Filipinas', 2016, 12),
    56812: (1973, 1973, 'Tardofranquismo', [MADRID], 'Balada triste de trompeta', 2010, 20),
    361777: (1994, 1995, '', [MADRID, PARIS], 'El hombre de las mil caras', 2016, 15),
}
# Futuros que faltaban: id -> (desde, hasta, etiqueta, lugares Tierra, lugares fuera, título, estreno, importancia)
ADD3_FUT = {
    218: (2029, 2029, 'La guerra contra las máquinas', [LA], [], 'Terminator', 1984, 100),
    75612: (2077, 2077, '', [('Nueva York', 40.71, -74.01)], [], 'Oblivion', 2013, 51),
    68726: (2025, 2025, '', [('Hong Kong', 22.32, 114.17)], [], 'Pacific Rim', 2013, 47),
}
OTRAS.update({
    218: [(1984, 1984, [LA], '')],
    120467: [(1968, 1968, [('Zubrowka (Europa central)', 51.15, 14.99)], ''), (1985, 1985, [('Zubrowka (Europa central)', 51.15, 14.99)], '')],
    56812: [(1937, 1937, [MADRID], 'Guerra civil española')],
})
MUNDOS_PELIS = {'arrakis': [(841, 'Dune (1984)')]}

# Recuperadas tras la regla del prólogo
CORR2.update({
    12445: (1998, 1998, '', None), 165: (2015, 2015, '', [HILL]), 196: (1885, 1885, 'Viejo Oeste', [HILL]),
    11778: (1967, 1968, 'Guerra de Vietnam', [('Pensilvania', 40.4, -79.9), ('Vietnam', 10.8, 106.7)]),
    83542: (1849, 1849, '', [('Océano Pacífico', -15.0, -150.0)]), 11232: (1876, 1876, '', [NY]),
    2134: (1899, 1900, 'Época victoriana', [LONDRES]), 1648: (-410, -410, 'Grecia clásica', [('Atenas', 37.98, 23.73)]),
    43824: (1917, 1918, 'Primera Guerra Mundial', [LONDRES]), 541524: (1920, 1929, 'Años veinte', [('Harlem (Nueva York)', 40.81, -73.95)]),
    11658: (1950, 1953, 'Guerra de Corea', [('Corea del Sur', 36.5, 127.8)]),
})
OTRAS.update({
    11778: [(1975, 1975, [('Saigón', 10.78, 106.70)], 'Caída de Saigón')],
    1648: [(1209, 1209, [('Mongolia', 47.9, 106.9)], ''), (1429, 1429, [('Orleans', 47.90, 1.91)], ''), (1805, 1805, [('Austria', 48.2, 16.37)], ''),
           (1879, 1879, [('Nuevo México', 34.5, -106.0)], ''), (1988, 1988, [('San Dimas (California)', 34.11, -117.81)], ''), (2688, 2688, [('San Dimas (California)', 34.11, -117.81)], '')],
    11232: [(2001, 2001, [NY], '')],
})

# Secuelas y sagas que faltaban (comprobadas en Wikidata)
HOGWARTS = ('Hogwarts (Escocia)', 56.8, -5.0)
ADD3.update({
    674: (1994, 1995, '', [HOGWARTS, LONDRES], 'Harry Potter y el cáliz de fuego', 2005, 90),
    675: (1995, 1996, '', [HOGWARTS, LONDRES], 'Harry Potter y la Orden del Fénix', 2007, 89),
    767: (1996, 1997, '', [HOGWARTS, LONDRES], 'Harry Potter y el misterio del príncipe', 2009, 89),
    58: (1701, 1800, 'Edad de oro de la piratería', [('Mar Caribe', 15.0, -75.0)], 'Piratas del Caribe: El cofre del hombre muerto', 2006, 84),
    285: (1701, 1800, 'Edad de oro de la piratería', [('Mar Caribe', 15.0, -75.0), ('Singapur', 1.29, 103.85)], 'Piratas del Caribe: En el fin del mundo', 2007, 85),
    2135: (1899, 1899, '', [NY], 'La máquina del tiempo', 2002, 44),
})
ADD3_FUT.update({
    604: (2199, 2199, '', [], ['Zion'], 'Matrix Reloaded', 2003, 66),
    605: (2199, 2199, '', [], ['Zion'], 'Matrix Revolutions', 2003, 65),
    8077: (2179, 2179, '', [], ['Fiorina 161'], 'Alien³', 1992, 53),
    70981: (2093, 2093, '', [], ['LV-223'], 'Prometheus', 2012, 65),
    126889: (2104, 2104, '', [], ['Origae-6'], 'Alien: Covenant', 2017, 50),
    945961: (2142, 2142, '', [], ['Estación Renaissance'], 'Alien: Romulus', 2024, 41),
    299534: (2023, 2023, '', [NY], [], 'Vengadores: Endgame', 2019, 90),
})
OTRAS.update({
    299534: [(1970, 1970, [('Camp Lehigh (Nueva Jersey)', 40.0, -74.5)], ''), (2012, 2012, [NY], '')],
    2135: [(2037, 2037, [NY], '')],
})

# Películas del presente colocadas por un prólogo o mal fechadas (revisión por géneros)
DROP2 |= {10351, 36679, 3160, 406563, 458723, 26953, 44247, 368006, 354556, 31603, 10186, 49953, 11584, 7364}

# Futuros que pasan en la Tierra pero venían sin lugar
CORR2.update({
    18874: (2034, 2034, '', [('Niihama (Japón)', 35.68, 139.69)]),
    775996: (2036, 2036, '', [('Ucrania', 48.5, 35.0)]),
    24458: (2055, 2055, '', [('Archivo Global (Ártico noruego)', 78.2, 15.6)]),
    49530: (2169, 2169, '', [('Los Ángeles', 34.05, -118.24)]),
    11561: (2173, 2173, '', [('Estados Unidos', 39.8, -98.6)]),
    14258: (2142, 2142, '', [('Ecoban (Corea)', 37.56, 126.97)]),
})
DROP2 |= {4923, 23056}

# Series que faltaban (ids de TMDB comprobados en Wikidata, P4983)
SERIES.update({
    62099: ('El ministerio del tiempo', 2015, 1491, 1491, '', [('Castilla', 39.86, -4.02)], 19),
    61260: ('Velvet', 2014, 1958, 1964, '', [MADRID], 17),
    66761: ('Medici', 2016, 1429, 1492, 'Renacimiento', [('Florencia', 43.77, 11.25)], 25),
    61697: ('Wolf Hall', 2015, 1529, 1536, 'Inglaterra de los Tudor', [LONDRES], 18),
    93812: ('The Great', 2020, 1745, 1762, '', [('San Petersburgo', 59.94, 30.31)], 23),
    54671: ('Penny Dreadful', 2014, 1891, 1892, 'Época victoriana', [LONDRES], 30),
    71769: ('El alienista', 2018, 1896, 1897, '', [NY], 20),
    39793: ('¡Llama a la comadrona!', 2012, 1957, 1972, '', [('Poplar (Londres)', 51.51, -0.02)], 20),
    79084: ('Pose', 2018, 1987, 1998, '', [NY], 27),
    59659: ('Halt and Catch Fire', 2014, 1983, 1994, 'Revolución informática', [('Dallas', 32.78, -96.80), ('San Francisco', 37.77, -122.42)], 25),
    41692: ('Paloma solitaria', 1989, 1876, 1877, 'Viejo Oeste', [('Texas', 31.0, -99.0), ('Montana', 47.0, -109.6)], 9),
    116135: ('Vikingos: Valhalla', 2022, 1002, 1016, 'Era vikinga', [('Kattegat (Noruega)', 60.4, 5.3), LONDRES], 23),
    46849: ('Hijos del Tercer Reich', 2013, 1941, 1945, 'Segunda Guerra Mundial', [BERLIN, ('Frente oriental', 53.9, 27.56)], 24),
    128008: ('Los herederos de la tierra', 2022, 1387, 1395, '', [('Barcelona', 41.38, 2.17)], 7),
})
OTRAS_SERIES.update({
    62099: [(1588, 1588, [('Lisboa', 38.72, -9.14)], 'La Armada Invencible'), (1940, 1940, [('Hendaya', 43.36, -1.77)], '')],
})
SERIES_FUT.update({
    106379: ('Fallout', 2024, 2296, 2296, '', [('Los Ángeles', 34.05, -118.24)], [], 38),
    63247: ('Westworld', 2016, 2052, 2053, '', [('Los Ángeles', 34.05, -118.24)], [], 56),
})
OTRAS_SERIES[106379] = [(2077, 2077, [('Los Ángeles', 34.05, -118.24)], 'El día de las bombas')]

# Famosas que faltaban (revisión de las 575 películas con más artículos en Wikipedia)
ADD3.update({
    207: (1959, 1959, '', [('Academia Welton (Vermont)', 44.0, -72.7)], 'El club de los poetas muertos', 1989, 86),
    239: (1929, 1929, 'Ley seca', [('Chicago', 41.88, -87.63), ('Florida', 26.0, -80.2)], 'Con faldas y a lo loco', 1959, 81),
    510: (1963, 1963, '', [('Salem (Oregón)', 44.94, -123.04)], 'Alguien voló sobre el nido del cuco', 1975, 78),
    242: (1979, 1980, '', [NY, ('Sicilia', 37.6, 14.0), ('Ciudad del Vaticano', 41.90, 12.45)], 'El padrino III', 1990, 76),
    1865: (1701, 1800, 'Edad de oro de la piratería', [LONDRES, ('Florida', 27.0, -81.5)], 'Piratas del Caribe: En mareas misteriosas', 2011, 74),
    87827: (1977, 1977, '', [('Pondicherry (India)', 11.93, 79.83), ('Océano Pacífico', -10.0, -130.0)], 'La vida de Pi', 2012, 73),
    11324: (1954, 1954, '', [('Isla Shutter (Boston)', 42.32, -70.95)], 'Shutter Island', 2010, 71),
    275: (1987, 1987, '', [('Fargo (Dakota del Norte)', 46.88, -96.79), ('Brainerd (Minnesota)', 46.36, -94.2)], 'Fargo', 1996, 62),
    127585: (1973, 1973, '', [PARIS, ('Washington D. C.', 38.89, -77.04)], 'X-Men: Días del futuro pasado', 2014, 61),
    583: (33, 33, '', [('Jerusalén', 31.78, 35.23)], 'La vida de Brian', 1979, 61),
    346364: (1988, 1989, '', [('Derry (Maine)', 44.8, -68.77)], 'It', 2017, 60),
    321612: (1701, 1800, '', [('Francia', 46.6, 2.2)], 'La bella y la bestia', 2017, 60),
    168672: (1978, 1980, '', [NY, ('Nueva Jersey', 40.06, -74.4)], 'La gran estafa americana', 2013, 59),
    254: (1933, 1933, 'Gran Depresión', [NY, ('Isla Calavera', -5.0, 95.0)], 'King Kong', 2005, 59),
    7131: (1887, 1888, '', [('Transilvania', 46.77, 23.6), PARIS, ROMA], 'Van Helsing', 2004, 58),
    1734: (1933, 1933, '', [LONDRES, ('Egipto', 26.8, 30.8)], 'El regreso de la momia', 2001, 58),
    762: (932, 932, '', [('Inglaterra', 52.5, -1.5)], 'Los caballeros de la mesa cuadrada', 1975, 58),
    618: (1861, 1871, 'Guerra de Secesión', [('Carolina del Sur', 33.8, -80.9)], 'El nacimiento de una nación', 1915, 58),
    2080: (1979, 1979, '', [('Three Mile Island (Pensilvania)', 40.15, -76.72)], 'X-Men orígenes: Lobezno', 2009, 57),
    962: (1898, 1898, 'Fiebre del oro de Klondike', [('Klondike (Yukón)', 64.0, -139.4)], 'La quimera del oro', 1925, 57),
    590: (1923, 1923, '', [('Richmond (Londres)', 51.46, -0.30)], 'Las horas', 2002, 57),
    13183: (1985, 1985, 'Guerra Fría', [NY], 'Watchmen', 2009, 56),
    2118: (1953, 1953, '', [('Los Ángeles', 34.05, -118.24)], 'L.A. Confidential', 1997, 55),
})
ADD3_FUT.update({
    76600: (2170, 2170, '', [], ['Pandora'], 'Avatar: El sentido del agua', 2022, 72),
    6479: (2012, 2012, '', [NY], [], 'Soy leyenda', 2007, 62),
})
OTRAS.update({
    127585: [(2023, 2023, [('China', 35.0, 103.0)], '')],
    2080: [(1845, 1845, [('Territorios del Noroeste (Canadá)', 62.4, -114.4)], '')],
    590: [(1951, 1951, [('Los Ángeles', 34.05, -118.24)], '')],
})

# Históricas, bélicas y biográficas que faltaban (revisión por géneros; ids comprobados en Wikidata)
ADD3.update({
    166426: (1701, 1800, 'Edad de oro de la piratería', [('Mar Caribe', 15.0, -75.0)], 'Piratas del Caribe: La venganza de Salazar', 2017, 64),
    855: (1993, 1993, '', [('Mogadiscio (Somalia)', 2.05, 45.32)], 'Black Hawk derribado', 2001, 54),
    8009: (1536, 1536, '', [('Glenfinnan (Escocia)', 56.87, -5.44)], 'Los inmortales', 1986, 51),
    11327: (1970, 1975, '', [('Estambul', 41.01, 28.98)], 'El expreso de medianoche', 1978, 50),
    10907: (1191, 1194, '', [('Nottingham', 52.95, -1.15)], 'Robin de los bosques', 1938, 47),
    10161: (1932, 1959, '', [('Dublín', 53.35, -6.26)], 'Mi pie izquierdo', 1989, 47),
    17295: (1954, 1957, 'Guerra de Argelia', [('Argel', 36.75, 3.06)], 'La batalla de Argel', 1966, 46),
    253412: (1996, 1996, '', [('Monte Everest', 27.99, 86.93)], 'Everest', 2015, 45),
    8818: (1934, 1952, '', [('Buenos Aires', -34.60, -58.38)], 'Evita', 1996, 45),
    75900: (1956, 1956, '', [LONDRES], 'Mi semana con Marilyn', 2011, 44),
    140823: (1961, 1961, '', [('Burbank (California)', 34.18, -118.31)], 'Al encuentro de Mr. Banks', 2013, 43),
    27854: (1937, 1937, 'Guerra civil española', [('Sierra de Guadarrama', 40.78, -4.0)], 'Por quién doblan las campanas', 1943, 43),
    43516: (1858, 1858, '', [('Lourdes', 43.09, -0.05)], 'La canción de Bernadette', 1943, 40),
    28145: (1932, 1932, 'Gran Depresión', [('Santa Mónica (California)', 34.01, -118.49)], 'Danzad, danzad, malditos', 1969, 40),
    5000: (1940, 1940, 'Segunda Guerra Mundial', [('Francia', 46.6, 2.2)], 'Juegos prohibidos', 1952, 40),
    87492: (1987, 1996, '', [('Pensilvania', 40.0, -75.5)], 'Foxcatcher', 2014, 39),
    2977: (1795, 1795, '', [('Hampshire', 51.06, -1.31)], 'La joven Jane Austen', 2007, 39),
    285783: (1974, 1974, '', [NY], 'El desafío', 2015, 38),
    89584: (1453, 1453, 'Caída de Constantinopla', [('Constantinopla', 41.01, 28.98)], 'Fetih 1453', 2012, 37),
    1024: (1952, 1954, '', [('Christchurch (Nueva Zelanda)', -43.53, 172.64)], 'Criaturas celestiales', 1994, 37),
    55787: (1931, 1931, 'Gran Depresión', [('Estados Unidos', 39.8, -98.6)], 'Agua para elefantes', 2011, 36),
    15600: (1973, 1973, 'Golpe de Estado en Chile', [('Santiago de Chile', -33.45, -70.67)], 'Desaparecido', 1982, 36),
    12537: (1867, 1867, 'Época victoriana', [('Lyme Regis (Inglaterra)', 50.72, -2.94)], 'La mujer del teniente francés', 1981, 36),
    25: (1990, 1991, 'Guerra del Golfo', [('Arabia Saudí', 24.0, 45.0), ('Kuwait', 29.3, 47.7)], 'Jarhead', 2005, 36),
    614917: (1990, 1995, '', [('Compton (California)', 33.9, -118.22)], 'El método Williams', 2021, 35),
    535544: (1927, 1927, '', [('Yorkshire', 54.0, -1.5)], 'Downton Abbey', 2019, 35),
    13909: (1876, 1876, 'Viejo Oeste', [('Monument Valley', 36.98, -110.1)], 'La legión invencible', 1949, 35),
    10537: (1965, 1971, '', [('Los Ángeles', 34.05, -118.24)], 'The Doors', 1991, 35),
    15497: (1942, 1943, 'Segunda Guerra Mundial', [('Inglaterra', 52.5, -1.5)], 'Almas en la hoguera', 1949, 33),
    6415: (1991, 1991, 'Guerra del Golfo', [('Irak', 33.2, 43.7)], 'Tres reyes', 1999, 33),
    1162: (1887, 1887, '', [('Tuscumbia (Alabama)', 34.73, -87.70)], 'El milagro de Ana Sullivan', 1962, 33),
    802219: (1976, 1978, '', [('Kingston (Jamaica)', 17.97, -76.79), LONDRES], 'Bob Marley: One Love', 2024, 32),
    37472: (1950, 1950, '', [('Hong Kong', 22.32, 114.17)], 'Ip Man 2', 2010, 32),
    7549: (1910, 1910, '', [('Shanghái', 31.23, 121.47)], 'El maestro de armas', 2006, 32),
    2428: (28, 30, '', [('Jerusalén', 31.78, 35.23), ('Galilea', 32.8, 35.5)], 'La historia más grande jamás contada', 1965, 32),
    1182047: (1973, 1986, '', [NY], 'The Apprentice', 2024, 31),
    414425: (1939, 1946, '', [('Misisipi', 32.7, -89.7)], 'Mudbound', 2017, 31),
    46774: (1919, 1919, 'Guerra civil rusa', [('Río Ural', 51.2, 51.4)], 'Chapáyev', 1934, 31),
    3060: (1917, 1918, 'Primera Guerra Mundial', [('Francia', 49.0, 3.5)], 'El gran desfile', 1925, 31),
    3033: (1957, 1957, '', [('Los Ángeles', 34.05, -118.24)], 'Dioses y monstruos', 1998, 31),
    339408: (1831, 1831, '', [('Condado de Southampton (Virginia)', 36.68, -77.1)], 'El nacimiento de una nación', 2016, 30),
    70667: (1947, 1947, '', [('Océano Pacífico', -12.0, -110.0)], 'Kon-Tiki', 2012, 30),
    10423: (1950, 1973, '', [('Hong Kong', 22.32, 114.17), ('San Francisco', 37.77, -122.42)], 'Dragón: La historia de Bruce Lee', 1993, 30),
    60308: (2002, 2002, '', [('Oakland', 37.80, -122.27)], 'Moneyball: rompiendo las reglas', 2011, 54),
    5153: (-218, -202, 'Segunda guerra púnica', [('Sicilia', 37.5, 15.0), ('Cartago', 36.85, 10.32)], 'Cabiria', 1914, 35),
    293: (1910, 1935, '', [('Missoula (Montana)', 46.87, -113.99)], 'El río de la vida', 1992, 40),
    8489: (1964, 1974, '', [('Miami', 25.76, -80.19), ('Kinshasa', -4.32, 15.31)], 'Ali', 2001, 40),
    398: (1959, 1965, '', [('Holcomb (Kansas)', 37.99, -100.99), NY], 'Truman Capote', 2005, 44),
    337401: (-139, 89, '', [('China', 35.0, 103.0)], 'Mulán', 2020, 48),
})
OTRAS.update({
    8009: [(1985, 1985, [NY], '')],
    140823: [(1906, 1906, [('Maryborough (Australia)', -25.54, 152.70)], '')],
})

ADD3.update({
    10734: (1960, 1962, '', [('Isla de Alcatraz', 37.83, -122.42)], 'Fuga de Alcatraz', 1979, 50),
    688: (1965, 1965, '', [('Condado de Madison (Iowa)', 41.33, -94.02)], 'Los puentes de Madison', 1995, 52),
    3580: (1928, 1935, '', [('Los Ángeles', 34.05, -118.24)], 'El intercambio', 2008, 53),
    400617: (1950, 1959, '', [LONDRES], 'El hilo invisible', 2017, 48),
    786: (1973, 1973, '', [('San Diego', 32.72, -117.16), NY], 'Casi famosos', 2000, 49),
    16: (1964, 1964, '', [('Washington (estado)', 47.4, -120.5)], 'Bailar en la oscuridad', 2000, 49),
    3109: (1920, 1929, '', [('Cong (Irlanda)', 53.54, -9.29)], 'El hombre tranquilo', 1952, 49),
})
MUNDOS_PELIS.setdefault('oz', []).append((68728, 'Oz, un mundo de fantasía'))
