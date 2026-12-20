/* Second hang: the record, decade by decade. Loaded after data.js. */
(function(){
const T = S.usTimeline, H = S.wikiHist, L = S.loc;
const R = ["RSSSF, An Overview of American Soccer History","https://www.rsssf.org/usadave/am-soc-overview.html"];
const RW = ["RSSSF, American Women's Soccer History","https://rsssf.org/usadave/am-soc-overview-wom.html"];
const WM = ["Wikipedia, History of the U.S. men's national team","https://en.wikipedia.org/wiki/History_of_the_United_States_men%27s_national_soccer_team"];
const add = (id,y,tr,hl,t,d,tags,th,src) => EV.push({id,y,tr,hl:hl||undefined,t,d,tags:tags||[],th:th||[],src});
/* 1860s */
add("w-1863b",1863.05,"world","high","Emancipation Proclamation","Slavery is abolished in the Confederate states and Black men may join the Union Army.",["Black"],["black"],[L]);
add("i-1862",1862.4,"imm","","Homestead Act","Any adult or head of household can claim 160 acres after five years of living on and improving it.",["Law"],["door"],[L]);
add("i-1864",1864.5,"imm","","Contract labor made legal","Congress legalizes the import of contract laborers. It bans the practice again in 1885.",["Law"],["door"],[L]);
add("s-1866",1866.8,"soc","high","The first game under association rules","On October 11, 1866 in Waukesha, Wisconsin, a Carroll College team beats a town side 5-2. It is the earliest known American game under association football rules.",[],["leagues"],[T,H]);
add("w-1868",1868.5,"world","","Fourteenth Amendment","Black Americans become citizens. A clause excluding 'Indians not taxed' keeps Native American men from voting.",["Black","Native American"],["black","door"],[L]);
add("i-1868",1868,"imm","","Japanese laborers arrive in Hawaii","Workers from Japan arrive to work the sugar cane plantations.",["Asia"],["door"],[L]);
add("s-1869",1869.85,"soc","","Princeton and Rutgers","In November 1869 the two colleges play what is often cited as the birth of both intercollegiate football and intercollegiate soccer.",[],["leagues"],[T,H]);
/* 1870s */
add("w-1870",1870.2,"world","high","Fifteenth Amendment","Black men gain the right to vote.",["Black"],["black"],[L]);
add("s-1873",1873.8,"soc","","Four colleges agree on rules","Princeton, Yale, Columbia and Rutgers meet in New York and draw up uniform rules based on the London rules of 1863.",[],["leagues"],[R]);
add("i-1876",1876.3,"imm","low","California investigates Chinese immigration","A state senate committee studies the 'effects' of Chinese immigration in 1876. Congress opens its own investigation the next year.",["Asia","Law"],["door"],[L]);
add("s-1876",1876.9,"soc","low","The colleges choose rugby","Harvard, Princeton and Columbia form the Intercollegiate Football Association on rugby rules, which ends most college soccer. The kicking game takes hold instead in the immigrant communities of Fall River, Kearny and St. Louis.",["Europe"],["mills","leagues"],[R,T]);
/* 1880s */
add("i-1880",1880.5,"imm","","The Italian exodus begins","Economic trouble, crop failures and politics start a mass emigration. Nearly four million Italians arrive in the United States.",["Europe"],["door"],[L]);
add("i-1882b",1882.6,"imm","","Russia's May Laws","New laws restrict where Jews can live and work. Over three decades more than three million people leave Russia for the United States.",["Europe","Jewish"],["door","home"],[L]);
add("s-1885",1885.9,"soc","","The first international on American soil","On November 28, 1885 a United States team loses 1-0 to Canada in Kearny, New Jersey. A year later it wins the return 3-2.",[],["wc","mills"],[T,R]);
add("w-1887",1887.5,"world","low","Dawes Act","Many Native American reservations are broken up into individual allotments.",["Native American"],["door"],[L]);
add("s-1888",1888.5,"soc","high","Fall River takes the cup","Fall River Rovers win the American Cup in 1888 and again in 1889.",["Europe"],["mills"],[R]);
/* 1890s */
add("s-1895",1895.3,"soc","high","National Association Football League","A league of New York and New Jersey clubs forms in West Hudson, around Kearny and Paterson.",["Europe"],["leagues","mills"],[H,T]);
add("w-1896",1896.4,"world","low","Plessy v. Ferguson","The Supreme Court upholds 'separate but equal' and segregation becomes law.",["Black"],["black"],[L]);
add("w-1898",1898.4,"world","","Spanish-American War","A four-month war ends with Cuban independence and United States control of Puerto Rico and Guam.",["Caribbean"],["latin"],[L]);
add("s-1898",1898.8,"soc","low","The cup and the league shut down","After the financial panic of 1893, Fall River teams withdraw, and by 1898 and 1899 both the American Football Association's cup and the New Jersey league are suspended.",[],["leagues","mills"],[T,H]);
/* 1900s */
add("w-1904",1904.3,"world","","FIFA is founded","FIFA forms in 1904. The United States has no national governing body it will recognize.",[],["wc"],[R]);
add("s-1904",1904.7,"soc","","Olympic soccer in St. Louis","A Canadian team wins the soccer competition at the 1904 Olympics, beating two American club sides.",[],["wc"],[T,WM]);
add("s-1905",1905.7,"soc","high","The Pilgrims tour","The English amateur side plays 17 games across North America and helps revive the American game.",["Europe"],["leagues"],[T]);
add("s-1906",1906.4,"soc","high","The cup and the league return","The American Cup resumes, won by West Hudson of Harrison, New Jersey. The National Association league restarts, and the St. Louis league turns professional.",[],["leagues","mills"],[T,R]);
add("i-1907b",1907.7,"imm","low","Gentlemen's Agreement","Japan agrees to stop issuing passports to laborers bound for the United States.",["Asia","Law"],["door"],[L]);
/* 1910s */
add("i-1911",1911,"imm","","Mexican labor for the Southwest","The Dillingham Commission calls Mexican laborers the best answer to labor shortages in the Southwest and exempts them from the head taxes.",["Latin America"],["door","latin"],[L]);
add("s-1912",1912.5,"soc","low","FIFA turns two American bodies away","Two rival associations apply to FIFA in 1912. FIFA refuses both and tells the country to form one national body.",[],["leagues"],[H]);
add("i-1913",1913.5,"imm","low","California's Alien Land Law","Immigrants 'ineligible to citizenship', which in practice means Asian immigrants, are barred from owning farmland.",["Asia","Law"],["door"],[L]);
add("i-1917",1917.3,"imm","low","The war turns on German Americans","After the United States enters World War I, anti-German feeling leads to the renaming of schools, foods, streets, towns and some families.",["Europe"],["door"],[L]);
add("s-1919",1919.6,"soc","high","Bethlehem Steel tours Scandinavia","After sweeping three American titles, Bethlehem Steel becomes the first American club to tour Europe, playing 14 games in Sweden and Denmark.",[],["mills"],[T]);
add("s-1920",1920.4,"soc","high","St. Louis wins the national cup","Ben Millers of St. Louis win the National Challenge Cup, the first champions from west of the Alleghenies.",[],["leagues"],[T]);
/* 1920s */
add("r-1922",1922.7,"rr","high","Dick, Kerr Ladies tour America","The English women's works team crosses the Atlantic in 1922 and plays men's professional sides, winning some of the games.",["Women","Europe"],["women"],[RW,R]);
add("w-1924",1924.5,"world","high","Native Americans made citizens","President Coolidge signs a bill granting Native Americans full citizenship.",["Native American"],["door"],[L]);
add("s-1924",1924.3,"soc","high","Fall River's double","The Marksmen become the first club to win the league and the National Challenge Cup in one year, the first of three straight league titles.",[],["mills","leagues"],[T,R]);
add("s-1925",1925.4,"soc","high","67 goals in a season","Archie Stark of Bethlehem Steel scores 67 goals in a 44-game league season, an American first-division record that still stands.",[],["mills"],[T]);
add("s-1927",1927.5,"soc","low","FIFA accuses the league of poaching","FIFA says American Soccer League clubs are signing European players still under contract. The federation's president travels to the 1927 FIFA Congress in Helsinki to answer for it.",["Europe"],["leagues"],[H]);
add("i-1929",1929.3,"imm","low","Quotas made permanent","Congress makes the annual immigration quotas permanent.",["Law"],["door"],[L]);
add("s-1929",1929.8,"soc","low","Peace, then the crash","The federation and the league settle the Soccer War in early October 1929. The stock market crashes about two weeks later.",[],["leagues"],[H]);
/* 1930s */
add("s-1930b",1931.1,"soc","low","The great mill clubs fold","Bethlehem Steel folds in 1930. The Fall River Marksmen fail in the winter of 1931 and are merged into a New York club.",[],["mills","leagues"],[R]);
add("s-1932",1932.5,"soc","low","No soccer at the Los Angeles Olympics","Disputes over the definition of an amateur, and over cost, keep soccer out of the 1932 Games.",[],["wc"],[T,H]);
add("r-1933",1933.7,"rr","","St. Louis amateurs rule the cup","Stix, Baer and Fuller, then Central Breweries, win the national Open Cup three years running from 1933.",[],["home"],[R]);
add("s-1934",1934.4,"soc","low","Rome: a 4-2 win, then 1-7","On May 24, 1934 Aldo 'Buff' Donelli scores four as the United States beats Mexico 4-2 in a qualifier played in Rome. Three days later Italy wins 7-1.",["Latin America"],["wc"],[T,R]);
add("s-1937",1937.5,"soc","","Kearny Scots, five straight","The Kearny Scots win the league every year from 1937 to 1941.",["Europe"],["mills","home"],[T,R]);
add("s-1938",1938.4,"soc","low","No team sent to France","The federation declines to send a team to the 1938 World Cup, citing the threat of war in Europe.",[],["wc"],[T]);
/* 1940s */
add("s-1941",1941.2,"soc","","The coaches organize","Ten coaches form the National Soccer Coaches Association in New York.",[],["youth"],[T]);
add("w-1941",1941.6,"world","high","Executive Order 8802","Discrimination is banned in federal hiring, job training and the defense industries.",["Black"],["black"],[L]);
add("i-1942b",1942.2,"imm","low","Japanese Americans sent to camps","After Pearl Harbor more than 1,000 Japanese American community leaders are jailed. In 1942 Executive Order 9066 authorizes camps for Japanese Americans on the Pacific Coast.",["Asia"],["door"],[L]);
add("i-1945",1945.9,"imm","","War Brides Act","Foreign-born spouses, fiancées and children of American servicemembers are allowed to immigrate.",["Law"],["door"],[L]);
add("s-1946",1946.5,"soc","low","A Midwest pro league lasts two seasons","The North American Soccer Football League puts teams in St. Louis, Chicago, Pittsburgh, Detroit and Toronto. Crowds run 2,000 to 4,000 and it is gone in two years.",[],["leagues"],[R]);
add("r-1947",1947.6,"rr","high","Ponta Delgada of Fall River","The club becomes the first to win the Open Cup and the National Amateur Cup in the same year.",["Europe"],["home","mills"],[T]);
add("s-1948",1948.4,"soc","","Liverpool and Djurgården in Brooklyn","The first game in the United States between two leading European teams.",["Europe"],[],[T]);
add("i-1948",1948.6,"imm","high","Displaced persons admitted","The United States admits people fleeing persecution after the war: 205,000 refugees within two years.",["Refugees","Europe"],["newc","door"],[L]);
/* 1950s */
add("s-1952",1952.3,"soc","","107,765 at Hampden Park","The United States men play Scotland in Glasgow in front of 107,765.",[],["wc"],[T]);
add("i-1952",1952.6,"imm","","McCarran-Walter Act","Naturalization is opened to all races. The national origins quotas stay.",["Asia","Law"],["door"],[L]);
add("s-1953",1953,"soc","","A Hall of Fame","The federation takes over the National Soccer Hall of Fame from the Philadelphia Old-Timers Association.",[],[],[T]);
add("r-1953",1953.7,"rr","","Ethnic clubs carry the league","In the early 1950s the Ukrainian Nationals of Philadelphia, the Philadelphia Americans, New York Hakoah and the Uhrik Truckers each win several league titles.",["Europe","Jewish"],["home"],[R]);
add("i-1959",1959.2,"imm","","The Cuban exodus","Castro's revolution sends more than 200,000 Cubans to the United States within three years. Freedom Flights from 1965 carry over 260,000 more.",["Caribbean","Latin America","Refugees"],["latin","newc"],[L]);
/* 1960s */
add("s-1960",1960.5,"soc","high","International Soccer League","A summer league of imported clubs starts in New York. Bangu of Brazil beats Kilmarnock of Scotland in the first final, and over six seasons Red Star Belgrade, Bayern Munich and Sporting Lisbon take part.",["Europe","Latin America"],["leagues"],[T,R]);
add("s-1961",1961.7,"soc","","CONCACAF is formed","The confederation for North and Central America and the Caribbean is founded at a meeting in Mexico City.",["Latin America","Caribbean"],["wc"],[T]);
add("i-1965b",1965.2,"imm","","The Bracero Program ends","It closes after employing almost 4.5 million Mexican nationals.",["Latin America"],["latin","door"],[L]);
add("r-1965",1965.4,"rr","high","The first women's college varsity team","Castleton State College in Vermont organizes the first women's varsity soccer team at an American college.",["Women"],["women"],[T,RW]);
add("s-1966",1966.6,"soc","high","Pelé plays in New York, and the World Cup is on television","Pelé makes his first American appearance for Santos against Benfica. The World Cup in England draws unexpectedly high American TV ratings and investors start planning leagues.",["Latin America"],["leagues"],[T,R]);
add("s-1967",1967.4,"soc","","Two rival leagues at once","The United Soccer Association and the unsanctioned National Professional Soccer League both start in 1967. The second loses its CBS contract after poor ratings and the two merge a year later.",[],["leagues"],[H]);
/* 1970s */
add("r-1976",1976.5,"rr","high","Girls take the field in high school","About 10,000 girls play high school soccer in 1976. By 1980 it is 41,000, by 1990 122,000 and by 2000 nearly 270,000.",["Women","Youth"],["women","youth"],[RW]);
add("s-1977",1977.7,"soc","high","77,691 at Giants Stadium","A Cosmos playoff against Fort Lauderdale sets a record crowd. The league averages about 13,400 a game, and Pelé wins his only title and plays his last match.",["Latin America"],["leagues"],[T,R]);
add("s-1978",1978.5,"soc","","24 teams outdoors, six indoors","The NASL grows from 18 teams to 24. The Major Indoor Soccer League begins with six.",[],["leagues"],[T]);
add("s-1979",1979.5,"soc","high","A network television deal","The NASL signs with ABC for 1979 and 1980.",[],["leagues"],[R]);
/* 1980s */
add("s-1980",1980.2,"soc","high","900,000 children playing","About 900,000 young people play organized soccer in 1980. It is 1.5 million by 1985, 2 million by 1990 and 3 million by 1995.",["Youth"],["youth"],[RW]);
add("r-1980",1980.9,"rr","high","Women's college championships begin","Cortland State wins an informal national championship in 1980 and North Carolina the first official one in 1981. In 1982 the NCAA holds its first women's tournament, and North Carolina wins that too.",["Women"],["women"],[RW,T]);
add("s-1982",1982.6,"soc","","The Cosmos' last title","New York wins the last of its five NASL championships.",[],["leagues"],[T]);
add("s-1983",1983.5,"soc","low","Team America","The national team is entered in the NASL as a club. It finishes last and is withdrawn. Between 1981 and 1983 the national team plays only two internationals.",[],["leagues","wc"],[H]);
add("r-1984",1984.1,"rr","high","Dallas Sting win abroad","A women's club team from Dallas wins the first international title for the United States at a FIFA-sanctioned world tournament.",["Women"],["women"],[T]);
add("s-1984b",1984.35,"soc","high","101,799 at the Olympic final","A record crowd in Pasadena watches France play Brazil for the gold medal at the Los Angeles Games.",[],["wc"],[T,R]);
add("s-1986",1986.4,"soc","low","Out of the 1986 World Cup","Costa Rica ends the qualifying run. FIFA, needing a new host, picks Mexico over the United States and Canada.",["Latin America"],["wc"],[H]);
add("i-1986",1986.85,"imm","high","Immigration Reform and Control Act","Undocumented immigrants who have lived in the country since 1982 can become legal residents.",["Latin America","Law"],["door","latin"],[L]);
add("s-1988",1988.5,"soc","high","The 1994 World Cup is awarded","FIFA names the United States host of the 1994 men's World Cup.",[],["wc"],[T]);
add("i-1988",1988.65,"imm","high","Civil Liberties Act","Survivors of the wartime internment of Japanese Americans receive $20,000 each and a presidential apology.",["Asia","Law"],["door"],[L]);
add("s-1989",1989.9,"soc","high","Caligiuri's goal","Paul Caligiuri's goal beats Trinidad and Tobago 1-0 and sends the men to a World Cup for the first time in 40 years.",["Caribbean"],["wc"],[T]);
/* 1990s */
add("s-1992",1992.5,"soc","low","The indoor league folds","The Major Indoor Soccer League closes after 15 years. Outdoors, a 21-team regional league is growing in its place.",[],["leagues"],[T,R]);
add("s-1993",1993.5,"soc","high","USA 2, England 0","The men beat England at U.S. Cup '93. The same year the plans for Major League Soccer are presented.",[],["leagues","wc"],[T]);
add("s-1994r",1994.95,"soc","high","The round of 16, for the first time in 64 years","At their own World Cup the men reach the knockout round and lose 1-0 to Brazil.",["Latin America"],["wc"],[T]);
add("r-1995",1995.2,"rr","high","A national women's league","The W-League starts play in 1995 with 19 teams, the first national league for women.",["Women"],["women","leagues"],[RW,H]);
add("s-1995",1995.6,"soc","high","Three past Argentina","The men beat Argentina 3-0 at the Copa América and reach the semifinals. A supporters' group, Sam's Army, forms the same year.",["Latin America"],["wc"],[T,R]);
add("s-1996b",1996.65,"soc","high","Olympic gold in front of 76,000","Women's soccer makes its Olympic debut in Atlanta and the United States beats China 2-1 in the final.",["Women"],["women","wc"],[T,RW]);
add("r-1997",1997.5,"rr","high","More women's college programs than men's","Women's programs pass men's in number in 1997. In 1981 there had been 77 women's teams to 521 men's; by 1999 it is 790 to 719.",["Women"],["women"],[RW]);
add("s-1998",1998.5,"soc","low","Last at the World Cup","The men finish last in France with one goal scored.",[],["wc"],[T]);
add("r-1998",1998.8,"rr","high","A woman enters the Hall of Fame","April Heinrichs becomes the first woman inducted into the National Soccer Hall of Fame.",["Women"],["women"],[T]);
/* 2000s */
add("s-2001",2001.3,"soc","high","The WUSA kicks off","A fully professional women's league opens in eight cities with about $40 million behind it and draws close to 8,000 a game.",["Women"],["women","leagues"],[RW,H]);
add("s-2004",2004.6,"soc","high","Gold in Athens","The women win every tournament they enter in 2004, 28 wins in all, and take Olympic gold.",["Women"],["women","wc"],[T]);
add("s-2005",2005.7,"soc","high","Top of the region","The men finish first in World Cup qualifying for the first time in 71 years, sealing it with a 2-0 win over Mexico in Columbus.",["Latin America"],["wc"],[T]);
add("s-2006",2006.5,"soc","low","Out in the first round","The men go home from the World Cup in Germany after the group stage.",[],["wc"],[T]);
add("s-2008b",2008.2,"soc","","A national academy league","U.S. Soccer's Development Academy completes its first year.",["Youth"],["youth"],[T]);
add("s-2008",2008.7,"soc","high","Gold in Beijing","The women win Olympic gold and finish the year with 33 wins, one loss and two draws.",["Women"],["women","wc"],[T]);
add("s-2009b",2009.2,"soc","","A second women's pro league","Women's Professional Soccer launches in 2009 with seven teams.",["Women"],["women","leagues"],[H,RW]);
add("s-2009",2009.6,"soc","high","Nearly 40,000 a game in Seattle","The Sounders average close to 40,000 fans in 2009. The men's national team beats Spain 2-0 and reaches the Confederations Cup final.",[],["leagues"],[R,H]);
/* 2010s */
add("s-2010",2010.5,"soc","high","A goal in stoppage time","Landon Donovan's last-minute goal puts the men through their World Cup group. They lose 2-1 to Ghana in the round of 16.",["Africa"],["wc"],[T]);
add("s-2011",2011.55,"soc","low","A final lost on penalties","The women draw 2-2 with Japan in the World Cup final and lose the shootout.",["Women","Asia"],["women","wc"],[T]);
add("s-2012b",2012.4,"soc","low","The second women's league closes","Women's Professional Soccer ceases operations on May 18, 2012.",["Women"],["women","leagues"],[H]);
add("s-2012",2012.65,"soc","high","Gold at Wembley, a first win at Azteca","The women beat Japan 2-1 for Olympic gold. The men win in Mexico City's Estadio Azteca for the first time, 1-0.",["Women","Latin America"],["women","wc"],[T]);
add("s-2014",2014.5,"soc","high","Out of the group, and a record in goal","The men come through a group with Germany and Portugal, then lose 2-1 to Belgium in extra time as Tim Howard sets a World Cup record for saves.",[],["wc"],[T,H]);
add("s-2015",2015.5,"soc","high","A third Women's World Cup","The women beat Japan in the final.",["Women","Asia"],["women","wc"],[T]);
add("s-2018",2018.5,"soc","high","2026 goes to North America","The United States, Canada and Mexico are chosen as joint hosts of the 2026 World Cup.",["Latin America"],["wc"],[T]);
add("s-2019b",2019.55,"soc","high","A fourth Women's World Cup","Seven wins in seven games and 26 goals.",["Women"],["women","wc"],[T]);
/* 2020s */
add("s-2020",2020.3,"soc","low","The pandemic stops play","COVID-19 halts most national team programming in 2020.",[],[],[T]);
add("s-2021",2021.6,"soc","high","Two finals won against Mexico","The men win the Gold Cup and the first Nations League, beating Mexico in both finals.",["Latin America"],["wc"],[T]);
add("s-2022b",2022.9,"soc","","Qatar","The men return to the World Cup, reach the round of 16 and lose 3-1 to the Netherlands.",[],["wc"],[H]);
add("s-2023",2023.6,"soc","low","Out in the round of 16","The women lose to Sweden on penalties, their earliest exit from a World Cup.",["Women"],["women","wc"],[T]);
add("s-2024b",2024.6,"soc","high","Gold in Paris","The women win Olympic gold, beating Brazil in the final.",["Women","Latin America"],["women","wc"],[T]);
add("s-2025b",2025.65,"soc","high","Thirty clubs","Major League Soccer, which started with 10 teams in 1996, has 30 in 2025.",[],["leagues"],[H]);

/* visuals for the second hang */
Object.assign(V, {
"s-1866":{k:"score",m:"5-2",rows:[["Carroll College",5,"Waukesha",2]]},
"s-1885":{k:"score",m:"0-1",rows:[["United States",0,"Canada",1],["United States",3,"Canada",2]]},
"s-1925":{k:"num",m:"67",n:"67",u:"goals in a 44-game season"},
"s-1934":{k:"score",m:"1-7",rows:[["United States",4,"Mexico",2],["Italy",7,"United States",1]]},
"s-1952":{k:"num",m:"107,765",n:"107,765",u:"at Hampden Park, Glasgow"},
"i-1948":{k:"num",m:"205,000",n:"205,000",u:"refugees admitted within two years"},
"i-1959":{k:"num",m:"200,000",n:"200,000",u:"Cubans within three years"},
"i-1965b":{k:"num",m:"4.5M",n:"4.5 million",u:"Mexican nationals employed, 1942 to 1964"},
"i-1880":{k:"num",m:"4M",n:"4 million",u:"Italians, nearly"},
"i-1882b":{k:"num",m:"3M",n:"3 million",u:"people leave Russia for the United States over three decades"},
"s-1977":{k:"num",m:"77,691",n:"77,691",u:"at Giants Stadium"},
"s-1984b":{k:"num",m:"101,799",n:"101,799",u:"at the Olympic final in Pasadena"},
"s-1989":{k:"score",m:"1-0",rows:[["Trinidad and Tobago",0,"United States",1]]},
"s-1993":{k:"score",m:"2-0",rows:[["United States",2,"England",0]]},
"s-1994r":{k:"score",m:"0-1",rows:[["United States",0,"Brazil",1]]},
"s-1995":{k:"score",m:"3-0",rows:[["United States",3,"Argentina",0]]},
"s-1996b":{k:"num",m:"76,000",n:"76,000",u:"at the Olympic final in Atlanta"},
"s-2005":{k:"score",m:"2-0",rows:[["United States",2,"Mexico",0]]},
"s-2010":{k:"score",m:"1-2",rows:[["United States",1,"Ghana",2]]},
"s-2011":{k:"score",m:"2-2",rows:[["United States",2,"Japan",2]]},
"s-2012":{k:"score",m:"2-1",rows:[["United States",2,"Japan",1],["Mexico",0,"United States",1]]},
"s-2014":{k:"score",m:"1-2",rows:[["Belgium",2,"United States",1]]},
"s-2019b":{k:"num",m:"26 goals",n:"26",u:"goals in seven straight wins"},
"s-2022b":{k:"score",m:"1-3",rows:[["Netherlands",3,"United States",1]]},
"s-2008":{k:"num",m:"33-1-2",n:"33-1-2",u:"wins, losses and draws in 2008"},
"s-2004":{k:"num",m:"28 wins",n:"28",u:"wins in 2004"},
"s-2009":{k:"num",m:"40,000",n:"40,000",u:"a game in Seattle, nearly"},
"s-2001":{k:"num",m:"8 cities",n:"8,000",u:"a game, close to, in eight cities"},
"r-1995":{k:"num",m:"19 teams",n:"19",u:"teams in the first season"},
"s-1978":{k:"bar",m:"24",u:"NASL teams",rows:[["1977",18,"18"],["1978",24,"24"]]},
"r-1976":{k:"bar",m:"270K",u:"Girls playing high school soccer",rows:[["1976",10,"10,000"],["1980",41,"41,000"],["1990",122,"122,000"],["2000",270,"nearly 270,000"]]},
"s-1980":{k:"bar",m:"900K",u:"Young people playing organized soccer",rows:[["1980",0.9,"900,000"],["1985",1.5,"1.5 million"],["1990",2,"2 million"],["1995",3,"3 million"]]},
"r-1997":{k:"bar",m:"790",u:"NCAA soccer programs",rows:[["Women 1981",77,"77"],["Men 1981",521,"521"],["Women 1999",790,"790"],["Men 1999",719,"719"]]},
"s-2025b":{k:"bar",m:"30",u:"MLS clubs",rows:[["1996",10,"10"],["2025",30,"30"]]}
});
window.DEC = {
1860:"A country at war with itself. Football is a schoolyard game with no agreed rules, and the first matches under association rules are played.",
1870:"The colleges pick rugby. The kicking game survives where British and Irish mill workers have settled.",
1880:"The first association, the first cup and the first international, all within a few miles of the Kearny thread mills. Congress passes its first law barring a people by name.",
1890:"The share of residents born abroad reaches its peak and Ellis Island opens. A professional league lasts 17 days, and a depression shuts the cup down.",
1900:"The largest wave of arrivals the country has seen. English touring sides revive the game and the cup returns.",
1910:"One national federation at last, a national cup and a first official international. Then the war.",
1920:"A professional league in the mill towns and 46,000 at the Polo Grounds. Congress closes the door with quotas, and the league tears itself apart.",
1930:"A World Cup semifinal in the first summer, then collapse. The league, the great mill clubs and the money all go.",
1940:"War, internment and the first cracks in exclusion. The game lives in ethnic clubs and factory towns.",
1950:"One afternoon in Belo Horizonte, then forty years away from the World Cup. Immigrant clubs own the Open Cup.",
1960:"The quotas end. Imported clubs, then whole new leagues, try to sell the game to television. A youth organization starts in a garage.",
1970:"Pelé fills Giants Stadium, Title IX opens school sports to girls, and registered youth players go from about 100,000 to 800,000.",
1980:"The professional league dies while the youth game keeps growing. The women's national team plays its first matches and the country wins the right to host a World Cup.",
1990:"A World Cup played, a World Cup hosted, a new league, and two world titles for the women.",
2000:"A quarterfinal, three million registered children, and two women's leagues launched and lost.",
2010:"Two more women's world titles and a league that holds. The men miss a World Cup, and fewer children play regularly.",
2020:"A pandemic, equal pay, record participation and a World Cup at home."
};
})();
