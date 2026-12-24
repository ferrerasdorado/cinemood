# Calendario de la ficción: genera datos/ficcion.json
# Cada título lleva el día en que pasa su historia (o el hecho real que cuenta), escrito a mano.
# El año solo se pone cuando la película lo dice o cuenta un hecho fechado; si no, None.
# Los ids de TMDB salen de Wikidata (P4947 / P4983) con ids.py: ids.json, ids2.json y los de series abajo.
# Uso: python herramientas/ficcion/construir.py
import json, os, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(os.path.dirname(AQUI))
IDS = {}
for f in ('ids.json', 'ids2.json'):
    IDS.update(json.load(open(os.path.join(AQUI, f), encoding='utf-8')))
IDS['Las 13 rosas'] = 27605          # Wikidata Q384998
SERIES = {'Stranger Things': 66732, 'Dark': 70523, 'Lost': 4607, 'Breaking Bad': 1396, 'Chernobyl': 87108, 'Band of Brothers': 4613}

# (título en Wikidata, título en España, estreno, mes, día, año de la historia o None, qué pasa ese día, [otras fechas (mes, día, año, texto)])
P = [
 # Enero
 ("Rocky", "Rocky", 1976, 1, 1, 1976, "Rocky Balboa se enfrenta a Apollo Creed por el título en el combate del bicentenario, en Filadelfia."),
 ("Bridget Jones's Diary", "El diario de Bridget Jones", 2001, 1, 1, None, "En el bufé de Año Nuevo de su madre, Bridget conoce a Mark Darcy y empieza su diario."),
 ("Spotlight", "Spotlight", 2015, 1, 6, 2002, "The Boston Globe publica la investigación sobre los abusos encubiertos en la archidiócesis de Boston."),
 ("Walk the Line", "En la cuerda floja", 2005, 1, 13, 1968, "Johnny Cash da su concierto en la prisión de Folsom."),
 ("Sully", "Sully", 2016, 1, 15, 2009, "El capitán Sullenberger posa un avión con 155 personas en el río Hudson."),
 ("Steve Jobs", "Steve Jobs", 2015, 1, 24, 1984, "Minutos antes de presentar el primer Macintosh."),
 ("Gandhi", "Gandhi", 1982, 1, 30, 1948, "Gandhi es asesinado en Nueva Delhi; la película empieza ese día."),
 ("Lincoln", "Lincoln", 2012, 1, 31, 1865, "La Cámara de Representantes vota la 13.ª enmienda, que abole la esclavitud."),
 # Febrero
 ("Groundhog Day", "Atrapado en el tiempo", 1993, 2, 2, None, "El Día de la Marmota en Punxsutawney, que Phil Connors vive una y otra vez."),
 ("Bridge of Spies", "El puente de los espías", 2015, 2, 10, 1962, "Intercambio de espías en el puente de Glienicke, en Berlín."),
 ("Eternal Sunshine of the Spotless Mind", "¡Olvídate de mí!", 2004, 2, 14, None, "San Valentín: Joel falta al trabajo, coge un tren a Montauk y conoce a Clementine."),
 ("Some Like It Hot", "Con faldas y a lo loco", 1959, 2, 14, 1929, "Joe y Jerry presencian la matanza de San Valentín en Chicago y huyen disfrazados de mujer."),
 ("Picnic at Hanging Rock", "Picnic en Hanging Rock", 1975, 2, 14, 1900, "Excursión de San Valentín a Hanging Rock, donde desaparecen tres alumnas y una profesora."),
 ("Sleepless in Seattle", "Algo para recordar", 1993, 2, 14, None, "Sam y Annie por fin se encuentran en lo alto del Empire State, el día de San Valentín."),
 ("Valentine's Day", "Historias de San Valentín", 2010, 2, 14, None, "Un San Valentín entero en Los Ángeles, con una docena de parejas cruzadas."),
 ("Letters from Iwo Jima", "Cartas desde Iwo Jima", 2006, 2, 19, 1945, "Los estadounidenses desembarcan en Iwo Jima, vistos desde las trincheras japonesas."),
 ("Hidden Figures", "Figuras ocultas", 2016, 2, 20, 1962, "John Glenn da tres vueltas a la Tierra con los cálculos de Katherine Johnson."),
 ("Malcolm X", "Malcolm X", 1992, 2, 21, 1965, "Malcolm X es asesinado en el Audubon Ballroom de Nueva York."),
 ("Miracle", "El milagro", 2004, 2, 22, 1980, "La selección universitaria de hockey de EE. UU. gana a la URSS en Lake Placid."),
 ("Flags of Our Fathers", "Banderas de nuestros padres", 2006, 2, 23, 1945, "Seis soldados levantan la bandera en el monte Suribachi, en Iwo Jima."),
 ("23-F: la película", "23-F: la película", 2011, 2, 23, 1981, "Tejero entra en el Congreso: el golpe de Estado, hora a hora."),
 # Marzo
 ("Salvador", "Salvador (Puig Antich)", 2006, 3, 2, 1974, "Salvador Puig Antich es ejecutado a garrote vil en Barcelona."),
 ("The Alamo", "El Álamo", 1960, 3, 6, 1836, "Cae la misión de El Álamo tras trece días de asedio."),
 ("Selma", "Selma", 2014, 3, 7, 1965, "El «domingo sangriento»: la policía carga contra la marcha en el puente Edmund Pettus."),
 ("Schindler's List", "La lista de Schindler", 1993, 3, 13, 1943, "Liquidación del gueto de Cracovia."),
 ("Julius Caesar", "Julio César", 1953, 3, 15, -44, "Los idus de marzo: César es asesinado en el Senado de Roma."),
 ("The Purge", "La noche de las bestias", 2013, 3, 21, 2022, "Empieza la Purga anual: doce horas en las que todo delito es legal."),
 ("The Breakfast Club", "El club de los cinco", 1985, 3, 24, 1984, "Sábado de castigo en el instituto Shermer para cinco alumnos que no se conocen."),
 ("The Great Escape", "La gran evasión", 1963, 3, 24, 1944, "La noche de la fuga por el túnel «Harry» del campo Stalag Luft III."),
 # Abril
 ("1917", "1917", 2019, 4, 6, 1917, "Dos cabos cruzan la tierra de nadie para detener un ataque que es una trampa."),
 ("Hotel Rwanda", "Hotel Rwanda", 2004, 4, 6, 1994, "Derriban el avión del presidente de Ruanda y empieza el genocidio."),
 ("Captain Phillips", "Capitán Phillips", 2013, 4, 8, 2009, "Piratas somalíes asaltan el Maersk Alabama."),
 ("Apollo 13", "Apolo 13", 1995, 4, 13, 1970, "«Houston, tenemos un problema»: explota un tanque de oxígeno camino de la Luna."),
 ("Titanic", "Titanic", 1997, 4, 14, 1912, "A las 23:40 el Titanic choca con un iceberg; se hunde de madrugada.", [(4, 10, 1912, "El Titanic zarpa de Southampton; Jack gana su billete al póquer.")]),
 ("Downfall", "El hundimiento", 2004, 4, 20, 1945, "Hitler celebra su último cumpleaños en el búnker mientras los soviéticos cercan Berlín."),
 ("Deepwater Horizon", "Marea negra", 2016, 4, 20, 2010, "Explota la plataforma petrolífera Deepwater Horizon en el golfo de México."),
 ("Chernobyl", "Chernóbil", 2019, 4, 26, 1986, "A la 1:23 explota el reactor 4 de la central de Chernóbil."),
 ("127 Hours", "127 horas", 2010, 4, 26, 2003, "Aron Ralston queda atrapado por una roca en un cañón de Utah."),
 # Mayo
 ("Zero Dark Thirty", "La noche más oscura", 2012, 5, 2, 2011, "Asalto a la casa de Abbottabad donde se esconde Bin Laden."),
 ("Darkest Hour", "El instante más oscuro", 2017, 5, 10, 1940, "Churchill es nombrado primer ministro el día que Alemania invade Francia y los Países Bajos."),
 ("Everest", "Everest", 2015, 5, 10, 1996, "Dos expediciones hacen cumbre y las sorprende la tormenta al bajar."),
 ("Bonnie and Clyde", "Bonnie y Clyde", 1967, 5, 23, 1934, "La emboscada final en una carretera de Luisiana."),
 ("Dazed and Confused", "Movida del 76", 1993, 5, 28, 1976, "Último día de clase en un instituto de Texas, y la noche que viene después."),
 # Junio
 ("Bobby", "Bobby", 2006, 6, 4, 1968, "Primarias de California en el hotel Ambassador; pasada la medianoche disparan a Robert Kennedy."),
 ("Midway", "Midway: Batalla en el Pacífico", 2019, 6, 4, 1942, "Empieza la batalla de Midway.", [(12, 7, 1941, "El ataque a Pearl Harbor, al principio de la película.")]),
 ("Saving Private Ryan", "Salvar al soldado Ryan", 1998, 6, 6, 1944, "El desembarco en la playa de Omaha, el Día D."),
 ("The Longest Day", "El día más largo", 1962, 6, 6, 1944, "El Día D contado desde todos los bandos, de la madrugada a la noche."),
 ("Band of Brothers", "Hermanos de sangre", 2001, 6, 6, 1944, "La compañía Easy salta en paracaídas sobre Normandía la noche del Día D."),
 ("Cinderella Man", "Cinderella Man. El hombre que no se dejó tumbar", 2005, 6, 13, 1935, "James J. Braddock pelea contra Max Baer por el título de los pesos pesados."),
 ("Friday the 13th", "Viernes 13", 1980, 6, 13, None, "Un viernes 13 de junio, el campamento Crystal Lake intenta reabrir."),
 ("Before Sunrise", "Antes del amanecer", 1995, 6, 16, 1994, "Jesse y Céline bajan del tren en Viena y pasean hasta el amanecer."),
 ("All the President's Men", "Todos los hombres del presidente", 1976, 6, 17, 1972, "Cinco hombres son detenidos dentro del edificio Watergate."),
 ("Waterloo", "Waterloo", 1970, 6, 18, 1815, "La batalla de Waterloo, la última de Napoleón."),
 ("Ford v Ferrari", "Le Mans '66", 2019, 6, 18, 1966, "Empiezan las 24 horas de Le Mans: Ford contra Ferrari."),
 ("Invictus", "Invictus", 2009, 6, 24, 1995, "Sudáfrica gana la final del Mundial de rugby ante Mandela."),
 # Julio
 ("Gettysburg", "Gettysburg", 1993, 7, 1, 1863, "Empieza la batalla de Gettysburg, que durará tres días."),
 ("Independence Day", "Independence Day", 1996, 7, 4, None, "El contraataque contra los alienígenas, el Día de la Independencia."),
 ("Jaws", "Tiburón", 1975, 7, 4, None, "Fin de semana del 4 de julio en Amity: el alcalde se niega a cerrar las playas."),
 ("Born on the Fourth of July", "Nacido el cuatro de julio", 1989, 7, 4, 1946, "Nace Ron Kovic; la película vuelve a esa fecha una y otra vez."),
 ("Zodiac", "Zodiac", 2007, 7, 4, 1969, "El asesino del Zodiaco ataca en Vallejo, California; la película empieza ahí."),
 ("The Shining", "El resplandor", 1980, 7, 4, 1921, "La foto final: Jack Torrance en el baile del 4 de julio de 1921 del hotel Overlook."),
 ("Lawrence of Arabia", "Lawrence de Arabia", 1962, 7, 6, 1917, "Lawrence y las tribus árabes toman Áqaba por sorpresa."),
 ("Bohemian Rhapsody", "Bohemian Rhapsody", 2018, 7, 13, 1985, "Queen toca en el Live Aid de Wembley."),
 ("Oppenheimer", "Oppenheimer", 2023, 7, 16, 1945, "La prueba Trinity: explota la primera bomba atómica en el desierto de Nuevo México."),
 ("Valkyrie", "Valkiria", 2008, 7, 20, 1944, "Stauffenberg deja una bomba en la Guarida del Lobo para matar a Hitler."),
 ("First Man", "First Man (El primer hombre)", 2018, 7, 20, 1969, "Neil Armstrong pisa la Luna."),
 ("Public Enemies", "Enemigos públicos", 2009, 7, 22, 1934, "Dillinger sale del cine Biograph de Chicago y cae abatido."),
 # Agosto
 ("Las 13 rosas", "Las 13 rosas", 2007, 8, 5, 1939, "Fusilamiento de las trece jóvenes en el cementerio del Este de Madrid."),
 ("Dog Day Afternoon", "Tarde de perros", 1975, 8, 22, 1972, "Un atraco a un banco de Brooklyn que acaba en un asedio televisado."),
 ("Braveheart", "Braveheart", 1995, 8, 23, 1305, "William Wallace es ejecutado en Londres."),
 ("Terminator 2: Judgment Day", "Terminator 2: el juicio final", 1991, 8, 29, 1997, "El día del Juicio Final que Sarah Connor intenta evitar."),
 ("The Queen", "The Queen", 2006, 8, 31, 1997, "Muere Diana de Gales en París y la reina se queda en Balmoral."),
 # Septiembre
 ("Harry Potter and the Philosopher's Stone", "Harry Potter y la piedra filosofal", 2001, 9, 1, None, "El expreso de Hogwarts sale del andén 9¾ a las once.", [(7, 31, None, "Harry cumple once años y Hagrid le entrega la carta de Hogwarts.")]),
 ("Back to the Future Part III", "Regreso al futuro III", 1990, 9, 2, 1885, "Marty llega al Viejo Oeste en el DeLorean para salvar a Doc."),
 ("The King's Speech", "El discurso del rey", 2010, 9, 3, 1939, "Jorge VI anuncia por radio la entrada del Reino Unido en la guerra."),
 ("Munich", "Múnich", 2005, 9, 5, 1972, "Un comando palestino secuestra a los atletas israelíes en la Villa Olímpica."),
 ("Breaking Bad", "Breaking Bad", 2008, 9, 7, None, "Walter White cumple cincuenta años, el día que empieza todo."),
 ("United 93", "United 93", 2006, 9, 11, 2001, "El vuelo 93 de United, el único de los cuatro que no llegó a su objetivo."),
 ("World Trade Center", "World Trade Center", 2006, 9, 11, 2001, "Dos policías quedan atrapados bajo los escombros de las Torres Gemelas."),
 ("Grave of the Fireflies", "La tumba de las luciérnagas", 1988, 9, 21, 1945, "«La noche del 21 de septiembre de 1945 morí»: así empieza Seita su historia."),
 ("Lost", "Perdidos", 2004, 9, 22, 2004, "El vuelo 815 de Oceanic se estrella en una isla del Pacífico."),
 # Octubre
 ("Donnie Darko", "Donnie Darko", 2001, 10, 2, 1988, "Un conejo le dice a Donnie que el mundo acabará en 28 días, 6 horas, 42 minutos y 12 segundos."),
 ("Black Hawk Down", "Black Hawk derribado", 2001, 10, 3, 1993, "Derriban dos helicópteros estadounidenses en Mogadiscio."),
 ("Mean Girls", "Chicas malas", 2004, 10, 3, None, "«Es 3 de octubre»: Cady contesta a Aaron Samuels."),
 ("Good Bye, Lenin!", "Good Bye, Lenin!", 2003, 10, 7, 1989, "La madre de Alex le ve detenido en una protesta y entra en coma.", [(11, 9, 1989, "Cae el Muro de Berlín mientras ella sigue en coma.")]),
 ("While at War", "Mientras dure la guerra", 2019, 10, 12, 1936, "Unamuno se enfrenta a Millán-Astray en el paraninfo de la Universidad de Salamanca."),
 ("Society of the Snow", "La sociedad de la nieve", 2023, 10, 13, 1972, "El avión del equipo de rugby uruguayo se estrella en los Andes."),
 ("Alive", "¡Viven!", 1993, 10, 13, 1972, "El avión del equipo de rugby uruguayo se estrella en los Andes."),
 ("The Right Stuff", "Elegidos para la gloria", 1983, 10, 14, 1947, "Chuck Yeager rompe la barrera del sonido."),
 ("Thirteen Days", "Trece días", 2000, 10, 16, 1962, "Kennedy ve las fotos de los misiles soviéticos en Cuba."),
 ("Back to the Future Part II", "Regreso al futuro II", 1989, 10, 21, 2015, "Marty y Doc llegan al futuro: Hill Valley, 21 de octubre de 2015."),
 ("Rush", "Rush", 2013, 10, 24, 1976, "Gran Premio de Japón bajo la lluvia: Hunt y Lauda se juegan el título."),
 ("Back to the Future", "Regreso al futuro", 1985, 10, 26, 1985, "A la 1:21, en el aparcamiento del centro comercial, Marty viaja al pasado.", [(11, 5, 1955, "Marty llega a 1955, el día que Doc inventa el condensador de fluzo."), (11, 12, 1955, "El rayo cae en la torre del reloj a las 22:04 y Marty vuelve a casa.")]),
 ("Ali", "Ali", 2001, 10, 30, 1974, "«Rumble in the Jungle»: Ali contra Foreman en Kinsasa."),
 ("Halloween", "La noche de Halloween", 1978, 10, 31, 1978, "Michael Myers vuelve a Haddonfield la noche de Halloween."),
 ("Hocus Pocus", "El retorno de las brujas", 1993, 10, 31, 1993, "Max enciende la vela de llama negra y las hermanas Sanderson vuelven."),
 ("E.T. the Extra-Terrestrial", "E.T., el extraterrestre", 1982, 10, 31, None, "Disfrazado de fantasma, E.T. sale de casa la noche de Halloween para llamar a su casa."),
 ("The Nightmare Before Christmas", "Pesadilla antes de Navidad", 1993, 10, 31, None, "Halloween en Halloween Town, justo antes de que Jack descubra la Navidad.", [(12, 24, None, "Jack se lanza a repartir regalos en su trineo.")]),
 # Noviembre
 ("Coco", "Coco", 2017, 11, 2, None, "Día de Muertos: Miguel cruza al mundo de los muertos."),
 ("Argo", "Argo", 2012, 11, 4, 1979, "Asaltan la embajada de EE. UU. en Teherán; seis diplomáticos escapan."),
 ("Dark", "Dark", 2017, 11, 4, 2019, "Mikkel desaparece en el bosque de Winden.", [(6, 21, 2019, "Michael Kahnwald se quita la vida; así empieza la serie."), (6, 27, 2020, "El apocalipsis de Winden.")]),
 ("V for Vendetta", "V de Vendetta", 2005, 11, 5, None, "«Recuerda, recuerda, el 5 de noviembre»: V vuela el Parlamento."),
 ("Stranger Things", "Stranger Things", 2016, 11, 6, 1983, "Will Byers desaparece de camino a casa en Hawkins."),
 ("JFK", "JFK: caso abierto", 1991, 11, 22, 1963, "Kennedy es asesinado en Dallas."),
 ("Jackie", "Jackie", 2016, 11, 22, 1963, "Jackie Kennedy, en el coche de Dallas y en los días que siguen."),
 ("Milk", "Mi nombre es Harvey Milk", 2008, 11, 27, 1978, "Harvey Milk y el alcalde Moscone son asesinados en el ayuntamiento de San Francisco."),
 # Diciembre
 ("Napoleon", "Napoleón", 2023, 12, 2, 1805, "La batalla de Austerlitz, un año exacto después de su coronación."),
 ("From Here to Eternity", "De aquí a la eternidad", 1953, 12, 7, 1941, "Los aviones japoneses atacan Pearl Harbor un domingo por la mañana."),
 ("Pearl Harbor", "Pearl Harbor", 2001, 12, 7, 1941, "El ataque japonés a Pearl Harbor."),
 ("Tora! Tora! Tora!", "¡Tora! ¡Tora! ¡Tora!", 1970, 12, 7, 1941, "El ataque a Pearl Harbor contado desde los dos bandos."),
 ("Operación Ogro", "Operación Ogro", 1979, 12, 20, 1973, "ETA vuela el coche de Carrero Blanco en Madrid."),
 ("2012", "2012", 2009, 12, 21, 2012, "El día del fin del mundo según el calendario maya."),
 ("Die Hard", "La jungla de cristal", 1988, 12, 24, None, "John McClane llega a la fiesta de Nochebuena del Nakatomi Plaza."),
 ("Die Hard 2", "La jungla 2: alerta roja", 1990, 12, 24, None, "Nochebuena en el aeropuerto de Dulles, un año después."),
 ("It's a Wonderful Life", "¡Qué bello es vivir!", 1946, 12, 24, 1945, "George Bailey, en el puente, recibe la visita de su ángel."),
 ("Home Alone", "Solo en casa", 1990, 12, 24, None, "A las nueve de la noche, los ladrones entran en casa de Kevin."),
 ("The Polar Express", "Polar Express", 2004, 12, 24, None, "Un tren se para delante de casa en plena Nochebuena."),
 ("Scrooged", "Los fantasmas atacan al jefe", 1988, 12, 24, None, "Frank Cross emite en directo «Cuento de Navidad» mientras le visitan tres fantasmas."),
 ("The Muppet Christmas Carol", "Los teleñecos en Cuento de Navidad", 1992, 12, 24, None, "Scrooge recibe a los tres espíritus en Nochebuena."),
 ("Love Actually", "Love Actually", 2003, 12, 24, None, "La función de Navidad del colegio y la carrera por el aeropuerto."),
 ("Spencer", "Spencer", 2021, 12, 24, 1991, "Diana llega a Sandringham para pasar la Navidad con la familia real."),
 ("Elf", "Elf", 2003, 12, 24, None, "Buddy ayuda a que el trineo de Santa vuelva a volar sobre Central Park."),
 ("Plácido", "Plácido", 1961, 12, 24, None, "«Siente un pobre a su mesa» en una ciudad de provincias, en Nochebuena."),
 ("The Day of the Beast", "El día de la bestia", 1995, 12, 24, None, "Un cura busca al Anticristo, que nacerá en Madrid en Nochebuena."),
 ("National Lampoon's Christmas Vacation", "¡Socorro! Ya es Navidad", 1989, 12, 24, None, "La Nochebuena de los Griswold, con primos, ardilla y luces."),
 ("Catch Me If You Can", "Atrápame si puedes", 2002, 12, 24, None, "Cada Nochebuena, Frank llama al agente que le persigue."),
 ("Gremlins", "Gremlins", 1984, 12, 24, None, "Los gremlins toman Kingston Falls en Nochebuena."),
 ("Klaus", "Klaus", 2019, 12, 24, None, "La primera Nochebuena de regalos en Smeerensburg."),
 ("Rocky IV", "Rocky IV", 1985, 12, 25, None, "Rocky pelea contra Drago en Moscú el día de Navidad."),
 ("The Impossible", "Lo imposible", 2012, 12, 26, 2004, "El tsunami del océano Índico arrasa la costa de Tailandia."),
 ("When Harry Met Sally...", "Cuando Harry encontró a Sally", 1989, 12, 31, None, "Harry cruza Nueva York corriendo para llegar antes de las campanadas."),
 ("The Apartment", "El apartamento", 1960, 12, 31, 1959, "Fran deja la fiesta de Nochevieja y corre al apartamento de Baxter."),
 ("The Godfather Part II", "El padrino. Parte II", 1974, 12, 31, 1958, "Nochevieja en La Habana: cae Batista y Michael besa a Fredo."),
 ("The Poseidon Adventure", "La aventura del Poseidón", 1972, 12, 31, None, "A medianoche, una ola gigante vuelca el transatlántico."),
 ("Strange Days", "Días extraños", 1995, 12, 31, 1999, "La última noche del milenio en Los Ángeles."),
 ("Boogie Nights", "Boogie Nights", 1997, 12, 31, 1979, "La fiesta de Nochevieja que cierra los setenta."),
 ("Ghostbusters II", "Cazafantasmas II", 1989, 12, 31, None, "La Estatua de la Libertad cruza Nueva York en Nochevieja."),
 ("Trading Places", "Entre pillos anda el juego", 1983, 12, 31, None, "La fiesta de Nochevieja en el tren a Nueva York."),
]

def main():
    out, faltan, vistos = [], [], set()
    for e in P:
        wd, t, pub, m, d, y, txt = e[:7]
        otras = e[7] if len(e) > 7 else []
        serie = wd in SERIES
        tid = SERIES.get(wd) if serie else IDS.get(wd)
        if not tid: faltan.append(wd); continue
        clave = ('tv' if serie else '') + str(tid)
        assert clave not in vistos, 'repetido: ' + wd
        vistos.add(clave)
        assert 1 <= m <= 12 and 1 <= d <= 31, wd
        f = {'id': tid, 't': t, 'e': pub, 'f': [[m, d] + ([y] if y is not None else []) + [txt]]}
        if serie: f['s'] = 1
        for (m2, d2, y2, txt2) in otras:
            f['f'].append([m2, d2] + ([y2] if y2 is not None else []) + [txt2])
        out.append(f)
    if faltan: sys.exit('Sin id: ' + ', '.join(faltan))
    # Enlace a la Máquina del tiempo: las épocas en que esa película aparece allí (si aparece)
    vr = {}
    for q in json.load(open(os.path.join(RAIZ, 'datos', 'viaje.json'), encoding='utf-8'))['pel']:
        k = ('tv' if q.get('s') else '') + str(q['id'])
        rs = vr.setdefault(k, [])
        for (x, y) in [(q['a'], q['b'])] + [(o[0], o[1]) for o in q.get('o', [])]:
            if [x, y] not in rs: rs.append([x, y])
    for f in out:
        k = ('tv' if f.get('s') else '') + str(f['id'])
        if k in vr: f['vr'] = vr[k]
    dias = len({(x[0], x[1]) for f in out for x in f['f']})
    dest = os.path.join(RAIZ, 'datos', 'ficcion.json')
    json.dump({'v': 1, 'fuente': 'Fechas de la propia historia o del hecho real que cuenta, revisadas a mano. Ids: Wikidata.', 'titulos': out},
              open(dest, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(out), 'títulos,', sum(len(f['f']) for f in out), 'fechas,', dias, 'días distintos ->', dest)

if __name__ == '__main__':
    main()
