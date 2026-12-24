# Correcciones y añadidos a mano para «Viaje en el tiempo».
# Solo datos bien conocidos de cada película (año o tramo en el que transcurre y lugar principal).
# Formato: tmdb: (ini, fin, etiqueta de época, [(lugar, lat, lon), ...] o None para conservar los de Wikidata)

CORR = {
    62:     (2001, 2001, '2001', None),
    197:    (1280, 1314, 'guerras de independencia de Escocia', [('Stirling', 56.12, -3.94)]),
    11886:  (1190, 1194, 'cruzada de Ricardo Corazón de León', [('Nottingham', 52.95, -1.15)]),
    665:    (26, 33, 'Judea romana', [('Jerusalén', 31.78, 35.23)]),
    271969: (26, 33, 'Judea romana', [('Jerusalén', 31.78, 35.23)]),
    652:    (-1194, -1184, 'guerra de Troya, según la tradición', [('Troya', 39.957, 26.239)]),
    346:    (1586, 1586, 'periodo Sengoku', None),
    279:    (1781, 1791, 'la Viena de Mozart', [('Viena', 48.21, 16.37)]),
    1495:   (1184, 1187, 'cruzadas', [('Jerusalén', 31.78, 35.23)]),
    967:    (-73, -71, 'tercera guerra servil', [('Capua', 41.11, 14.21)]),
    616:    (1876, 1877, 'rebelión de Satsuma', None),
    10139:  (1970, 1978, 'años 70', [('San Francisco', 37.76, -122.43)]),
    5915:   (1990, 1992, 'principios de los 90', [('Alaska', 63.73, -148.91)]),
    296098: (1957, 1962, 'Guerra Fría', [('Berlín', 52.52, 13.40), ('Brooklyn', 40.65, -73.95)]),
    4348:   (1797, 1797, 'Inglaterra georgiana', None),
    1955:   (1884, 1890, 'época victoriana', [('Londres', 51.51, -0.13)]),
    1369:   None,
    387592: None,   # El cavernícola: comedia sin época
    10156:  None,   # La loca historia del mundo: comedia de varias épocas
    11970:  None,   # Hércules (Disney): mitología
   # Rambo II: pasa en su propio presente
    1535:   None,   # Spy Game: marco en su propio presente
    2024:   (1776, 1781, 'guerra de Independencia de EE. UU.', None),
    874:    (1529, 1535, 'Inglaterra de Enrique VIII', [('Londres', 51.51, -0.13)]),
    2000:   (1560, 1561, 'conquista de América', None),
    11416:  (1750, 1758, 'misiones jesuitas', [('Cataratas del Iguazú', -25.69, -54.44)]),
    866:    (1903, 1904, 'Londres eduardiano', None),
    895:    (1400, 1424, 'Rusia medieval', None),
    9361:   (1757, 1757, 'guerra franco-india', [('Fuerte William Henry', 43.42, -73.71)]),
    1427:   (1738, 1766, 'Francia del siglo XVIII', None),
    1911:   (922, 922, 'era vikinga', None),
    10501:  (1519, 1519, 'conquista de América', None),
    4518:   (1554, 1563, 'Inglaterra isabelina', None),
    53182:  (-480, -480, 'guerras médicas', [('Salamina', 37.95, 23.50)]),
    18988:  (1183, 1183, 'Plantagenet', None),
    8095:   (-48, -30, 'final de la República romana', [('Alejandría', 31.20, 29.92), ('Roma', 41.89, 12.49)]),
    96724:  (1874, 1876, 'Rusia zarista', None),
    1439:   (1862, 1862, 'reino de Siam', [('Bangkok', 13.75, 100.50)]),
    9313:   (1662, 1662, 'Francia de Luis XIV', [('París', 48.86, 2.35)]),
    10235:  (1240, 1242, 'Rus de Nóvgorod', None),
    7840:   (-10000, -10000, 'prehistoria', None),
    14756:  (1935, 1950, 'segunda guerra sino-japonesa', [('Foshan', 23.02, 113.12)]),
    25376:  (1974, 1999, 'Argentina, de 1974 a 1999', None),
    4517:   (1585, 1588, 'Armada Invencible', None),
    26428:  (391, 415, 'Alejandría romana', [('Alejandría', 31.20, 29.92)]),
    87093:  (1958, 1966, 'años 50 y 60', None),
    121856: (1492, 1492, 'conquista de Granada', [('Granada', 37.18, -3.60)]),
    79:     (-227, -227, 'Reinos Combatientes', None),
    1492:   (1492, 1500, 'descubrimiento de América', [('La Española', 19.0, -70.7)]),
    531428: (1770, 1770, 'Francia del siglo XVIII', None),
    9453:   (37, 41, 'Imperio romano', [('Roma', 41.89, 12.49)]),
    11620:  (64, 68, 'Roma de Nerón', [('Roma', 41.89, 12.49)]),
    1887:   (1770, 1789, 'Versalles', [('Versalles', 48.80, 2.12)]),
    780:    (1431, 1431, 'guerra de los Cien Años', [('Ruan', 49.44, 1.10)]),
    10047:  (1412, 1431, 'guerra de los Cien Años', None),
    11953:  (1572, 1575, 'periodo Sengoku', None),
    11969:  (1879, 1882, 'Viejo Oeste', [('Tombstone', 31.71, -110.07)]),
    339877: (1891, 1891, 'tras la muerte de Van Gogh', [('Auvers-sur-Oise', 49.07, 2.17)]),
    18320:  (1837, 1840, 'época victoriana', None),
    504949: (1413, 1415, 'guerra de los Cien Años', [('Azincourt', 50.46, 2.13)]),
    11400:  (1607, 1617, 'colonia de Jamestown', [('Jamestown', 37.21, -76.78), ('Londres', 51.51, -0.13)]),
    432527: (1303, 1303, 'sitio de Chittorgarh', [('Chittorgarh', 24.89, 74.65)]),
    98:     (180, 180, 'Imperio romano', [('Roma', 41.89, 12.49), ('Germania', 50.0, 10.0), ('Zucchabar (Argelia)', 36.3, 2.2)]),
    72976:  (1865, 1865, 'guerra de Secesión', [('Washington D. C.', 38.90, -77.04)]),
    530915: (1917, 1917, 'Primera Guerra Mundial', [('Frente occidental', 50.0, 2.8)]),
    872585: (1926, 1959, 'de 1926 a 1959', [('Los Álamos', 35.88, -106.30), ('Washington D. C.', 38.90, -77.04)]),
    1966:   (-356, -323, 'vida de Alejandro Magno', [('Pela', 40.76, 22.52), ('Babilonia', 32.54, 44.42)]),
    42668:  (-356, -323, 'vida de Alejandro Magno', [('Pela', 40.76, 22.52), ('Babilonia', 32.54, 44.42)]),
    169818: (-218, -216, 'segunda guerra púnica', [('Alpes', 45.2, 6.9)]),
    18019:  (-44, -44, 'asesinato de Julio César', [('Roma', 41.89, 12.49)]),
    76649:  (79, 79, 'erupción del Vesubio', [('Pompeya', 40.75, 14.49)]),
    16638:  (1081, 1099, 'Reconquista', [('Valencia', 39.47, -0.38), ('Burgos', 42.34, -3.70)]),
    617653: (1386, 1386, 'guerra de los Cien Años', [('París', 48.86, 2.35), ('Normandía', 49.18, -0.37)]),
    3059:   (-539, 1916, 'cuatro épocas a la vez', [('Babilonia', 32.54, 44.42), ('Jerusalén', 31.78, 35.23), ('París', 48.86, 2.35)]),
    62204:  (-80000, -80000, 'hace 80.000 años', [('Europa', 48.0, 10.0)]),
    454227: (1304, 1307, 'guerras de independencia de Escocia', [('Escocia', 56.5, -4.2)]),
}

# Películas que Wikidata no trae con época. tmdb: (ini, fin, época, [(lugar, lat, lon)], título, estreno)
ADD = {
    1579:    (1500, 1520, 'principios del siglo XVI', [('Península de Yucatán', 20.0, -89.0)], 'Apocalypto', 2006),
    615:     (30, 33, 'Judea romana', [('Jerusalén', 31.78, 35.23)], 'La pasión de Cristo', 2004),
    11051:   (26, 33, 'Judea romana', [('Jerusalén', 31.78, 35.23)], 'La última tentación de Cristo', 1988),
    24973:   (-1353, -1336, 'Egipto de Akenatón', [('Amarna', 27.64, 30.90)], 'Sinuhé, el egipcio', 1954),
    1368337: (-1184, -1174, 'regreso de Troya, según la tradición', [('Ítaca', 38.43, 20.68)], 'La Odisea', 2026),
    558449:  (200, 211, 'Imperio romano', [('Roma', 41.89, 12.49)], 'Gladiator II', 2024),
    147441:  (-1300, -1250, 'Egipto de Ramsés II', [('Menfis', 29.85, 31.25)], 'Exodus: Dioses y reyes', 2014),
    29266:   (1805, 1812, 'guerras napoleónicas', [('Moscú', 55.75, 37.62)], 'Guerra y paz', 1965),
    11645:   (1501, 1600, 'periodo Sengoku', [('Japón', 35.0, 137.0)], 'Ran', 1985),
    568:     (1970, 1970, 'carrera espacial', [('Houston', 29.55, -95.09)], 'Apolo 13', 1995),
    640:     (1963, 1969, 'años 60', [('Nueva York', 40.71, -74.0)], 'Atrápame si puedes', 2002),
    9764:    (1902, 1910, 'Siberia zarista', [('Krai de Primorie', 45.0, 134.0)], 'Dersu Uzala', 1975),
    961:     (1862, 1862, 'guerra de Secesión', [('Georgia', 34.9, -85.2)], 'El maquinista de La General', 1926),
    89:      (1938, 1938, 'víspera de la Segunda Guerra Mundial', [('Venecia', 45.44, 12.33), ('Petra', 30.33, 35.44)], 'Indiana Jones y la última cruzada', 1989),
    217:     (1957, 1957, 'Guerra Fría', [('Nevada', 37.0, -116.0), ('Perú', -13.5, -72.0)], 'Indiana Jones y el reino de la calavera de cristal', 2008),
    1402:    (1981, 1981, 'principios de los 80', [('San Francisco', 37.77, -122.42)], 'En busca de la felicidad', 2006),
    88794:   (1919, 1972, 'de 1919 a 1972', [('Washington D. C.', 38.90, -77.04)], 'J. Edgar', 2011),
    12246:   (1172, 1206, 'ascenso de Gengis Kan', [('Mongolia', 47.9, 106.9)], 'Mongol', 2007),
    12289:   (208, 208, 'Tres Reinos', [('Chibi', 29.72, 113.90)], 'Acantilado rojo', 2008),
}

# Futuros que Wikidata no trae
ADD_MAS = {
    24248: (33, 64, 'Judea y Roma del siglo I', [('Jerusalén', 31.78, 35.23), ('Roma', 41.89, 12.49)], 'Barrabás', 1961),
    31510: (26, 33, 'Judea romana', [('Jerusalén', 31.78, 35.23)], 'Ben-Hur', 1925),
    43332: (37, 41, 'Roma de Calígula', [('Roma', 41.89, 12.49)], 'Demetrio y los gladiadores', 1954),
    24192: (-4, 33, 'vida de Jesús', [('Jerusalén', 31.78, 35.23)], 'El Evangelio según san Mateo', 1964),
    29912: (33, 37, 'Imperio romano', [('Jerusalén', 31.78, 35.23), ('Roma', 41.89, 12.49)], 'La túnica sagrada', 1953),
    26842: (610, 632, 'nacimiento del islam', [('La Meca', 21.42, 39.83)], 'El mensaje', 1976),
    235260: (-4, 33, 'vida de Jesús', [('Jerusalén', 31.78, 35.23)], 'Hijo de Dios', 2014),
    2447:  (-6, -4, 'nacimiento de Jesús', [('Belén', 31.70, 35.20)], 'Natividad', 2006),
    19972: (-480, -480, 'guerras médicas', [('Termópilas', 38.80, 22.54)], 'El león de Esparta', 1962),
    42564: (-2589, -2566, 'Egipto de Keops', [('Guiza', 29.98, 31.13)], 'Tierra de faraones', 1955),
}
ADD.update(ADD_MAS)

ADD_FUT = {
    603:    (2199, 2199, 'hacia 2199', [], 'Matrix', 1999),
    861:    (2084, 2084, '2084', [('Marte', None, None)], 'Desafío total', 1990),
}

# Mundos imaginarios: fuera de la historia. id: (nombre, frase, color, [tmdb...])
MUNDOS = [
    ('galaxia', 'Una galaxia muy lejana', 'Hace mucho tiempo…', '#e8c26a', [11, 1891, 1892, 1893, 1894, 1895, 140607, 181808, 181812, 330459, 348350]),
    ('arrakis', 'Arrakis', 'El planeta del desierto', '#d98b4a', [438631, 693134]),
    ('tierra-media', 'Tierra Media', 'La Tercera Edad', '#7fae6a', [120, 121, 122, 49051, 57158, 122917]),
    ('narnia', 'Narnia', 'Al otro lado del armario', '#9fc3e6', [411, 2454]),
    ('oz', 'Oz', 'Más allá del arcoíris', '#62c08a', [630]),
    ('maravillas', 'País de las Maravillas', 'Por la madriguera', '#c98ad8', [12092, 12155]),
    ('nunca-jamas', 'Nunca Jamás', 'Segunda estrella a la derecha', '#f0a868', [10693, 879]),
]

TITULOS = {
    62: '2001: Una odisea del espacio', 85: 'En busca del arca perdida', 87: 'Indiana Jones y el templo maldito',
    603: 'Matrix', 861: 'Desafío total', 438631: 'Dune', 693134: 'Dune: Parte dos', 10693: 'Peter Pan',
    12289: 'Acantilado rojo', 165: 'Regreso al futuro II', 11: 'La guerra de las galaxias',
    1892: 'El retorno del Jedi', 120: 'El Señor de los Anillos: La Comunidad del Anillo',
    411: 'Las crónicas de Narnia: El león, la bruja y el armario', 12155: 'Alicia en el país de las maravillas',
}

# Títulos con los que se estrenaron en España (para cuando TMDB aún no ha respondido)
TITULOS.update({
    278: 'Cadena perpetua', 105: 'Regreso al futuro', 22: 'Piratas del Caribe: La maldición de la Perla Negra', 453: 'Una mente maravillosa',
    10198: 'Tiana y el sapo', 497: 'La milla verde', 6977: 'No es país para viejos', 76203: '12 años de esclavitud', 1124: 'El truco final (El prestigio)',
    9994: 'Basil, el ratón superdetective', 1934: 'Shakespeare enamorado', 286217: 'Marte (The Martian)', 9078: 'Merlín el encantador',
    15121: 'Sonrisas y lágrimas', 11688: 'El emperador y sus locuras', 581: 'Bailando con lobos', 466272: 'Érase una vez en… Hollywood',
    1495: 'El reino de los cielos', 196: 'Regreso al futuro III', 205596: 'Descifrando Enigma', 11778: 'El cazador', 363088: 'Ant-Man y la Avispa',
    606: 'Memorias de África', 9443: 'Carros de fuego', 438148: 'Minions: El origen de Gru', 5915: 'Hacia rutas salvajes', 273248: 'Los odiosos ocho',
    8055: 'El lector', 11036: 'El diario de Noa', 296098: 'El puente de los espías', 13885: 'Sweeney Todd: El barbero diabólico de la calle Fleet',
    207703: 'Kingsman: Servicio secreto', 9693: 'Hijos de los hombres', 12311: 'Rebelión a bordo', 5176: 'El tren de las 3:10', 576: 'Grupo salvaje',
    595: 'Matar a un ruiseñor', 117: 'Los intocables de Eliot Ness', 853: 'Enemigo a las puertas', 874: 'Un hombre para la eternidad', 713: 'El piano',
    642: 'Dos hombres y un destino', 488: 'La reina de África', 57212: 'Caballo de batalla', 152: 'Star Trek: La película', 3114: 'Centauros del desierto',
    1213: 'El talento de Mr. Ripley', 1427: 'El perfume: Historia de un asesino', 9361: 'El último mohicano', 4584: 'Sentido y sensibilidad',
    975: 'Senderos de gloria', 1911: 'El guerrero nº 13', 43278: 'La vida de Emile Zola', 4488: 'Viernes 13', 53182: '300: El origen de un imperio',
    10501: 'La ruta hacia El Dorado', 4176: 'Asesinato en el Orient Express', 392044: 'Asesinato en el Orient Express', 5925: 'La gran evasión',
    69: 'En la cuerda floja', 9427: 'Full Monty', 9476: 'Destino de caballero', 8619: 'Master and Commander: Al otro lado del mundo',
    5255: 'Polar Express', 446354: 'Los archivos del Pentágono', 8342: 'En tierra de nadie', 4442: 'El secreto de los hermanos Grimm',
    1439: 'Ana y el rey', 10849: 'La rosa púrpura de El Cairo', 203801: 'Operación U.N.C.L.E.', 379686: 'Space Jam: Nuevas leyendas',
    981: 'Historias de Filadelfia', 220: 'Al este del Edén', 857: 'Salvar al soldado Ryan', 3635: 'La joven de la perla', 76649: 'Pompeya',
    62204: 'En busca del fuego', 4348: 'Orgullo y prejuicio', 82695: 'Los miserables',
})
