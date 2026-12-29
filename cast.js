// ===== cast.js — بيانات الممثلين + عرضهم =====
// avatar يمكن أن يبقى "" فتظهر الأحرف الأولى بدل الصورة
// في العنوان: cast:["nm7228705"]  أو مع اسم الشخصية: cast:[{ id:"nm7228705", role:"Ginny Miller" }]
const M = "https://m.media-amazon.com/images/M/";
const CAST = [
  { id:"nm2855622", nametext:"Taylor Geare", avatar:M+"MV5BNTBjMDgyMDgtMjE5Yi00OTExLWIwYjQtOTllNGU5ZDI4YzdhXkEyXkFqcGc@._V1_CR152,155,1816,2725_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0000138", nametext:"Leonardo DiCaprio", avatar:M+"MV5BMjI0MTg3MzI0M15BMl5BanBnXkFtZTcwMzQyODU2Mw@@._V1_QL75_UX280_CR0,3,280,280_.jpg" },
  { id:"nm0330687", nametext:"Joseph Gordon-Levitt", avatar:M+"MV5BMTY3NTk0NDI3Ml5BMl5BanBnXkFtZTgwNDA3NjY0MjE@._V1_QL75_UX280_CR0,16,280,280_.jpg" },
  { id:"nm0680983", nametext:"Elliot Page",      avatar:M+"MV5BZmM3ZjE2M2QtYzljOC00ZTI4LWFhNTItOWVhNTkzM2JhOTE3XkEyXkFqcGc@._V1_QL75_UX280_CR0,0,280,280_.jpg" },
  { id:"nm0362766", nametext:"Tom Hardy",        avatar:M+"MV5BMTQ3ODEyNjA4Nl5BMl5BanBnXkFtZTgwMTE4ODMyMjE@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0614165", nametext:"Cillian Murphy",   avatar:M+"MV5BNWM3NTg0NGYtNTFmYS00OWY1LTlkNTgtNzZlMWY4OGRmMmEzXkEyXkFqcGc@._V1_CR1542,983,1114,1670_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0182839", nametext:"Marion Cotillard", avatar:M+"MV5BMTQxNTEzNTkwNF5BMl5BanBnXkFtZTcwNzQ2NDIwOQ@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm3526370", nametext:"Brianne Howey",    avatar:M+"MV5BYzg5MGVkNzYtYzZkNy00NDlmLWI4NGQtNTA2OWZmNDhhMzk0XkEyXkFqcGc@._V1_CR255,1,697,1045_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm7228705", nametext:"Antonia Gentry",   avatar:M+"MV5BMzJiY2RmYTEtMDAyYS00OWNiLWE0YjYtMTVmYWM4OTg3ZmFkXkEyXkFqcGc@._V1_QL75_UY280_CR70,0,280,280_.jpg" },
  { id:"nm9798289", nametext:"Diesel La Torraca",avatar:M+"MV5BNzY1ZjUyNzUtN2Q3OS00NDgwLWEzOTYtYzE2ODA5OTBhODhlXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm6595038", nametext:"Felix Mallard",    avatar:M+"MV5BODQ4NDY3MWQtOWY3Zi00MjE5LThiMGQtNjllOGZlZDJhOWJmXkEyXkFqcGc@._V1_QL75_UX280_CR0,0,280,280_.jpg" },
  { id:"nm2741235", nametext:"Sara Waisglass",   avatar:M+"MV5BZDQzZGM3ZTMtNDVmYy00Yjk4LWI5NTMtY2NhZmU2ZWE3ODM4XkEyXkFqcGc@._V1_CR293,462,2492,3738_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0165101", nametext:"Patricia Clarkson",avatar:M+"MV5BMTgyMjI2MjY1NV5BMl5BanBnXkFtZTcwODUyNjkxMw@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0931329", nametext:"Michelle Williams",avatar:M+"MV5BMjExNjY5NDY0MV5BMl5BanBnXkFtZTgwNjQ1Mjg1MTI@._V1_QL75_UX280_CR0,25,280,280_.jpg" },
  { id:"nm0001426", nametext:"Ben Kingsley",     avatar:M+"MV5BOTU2Njg2NzM4M15BMl5BanBnXkFtZTgwNjYwNjQwMTI@._V1_QL75_UX280_CR0,4,280,280_.jpg" },
  { id:"nm0749263", nametext:"Mark Ruffalo",     avatar:M+"MV5BM2JiYzA0ZGItNmFhYy00MjIyLWEwN2QtMzRmNDUyNjNiZjBiXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0607865", nametext:"Emily Mortimer",   avatar:M+"MV5BMTM2NjIzMDg3NV5BMl5BanBnXkFtZTcwNDQ5MzczNA@@._V1_QL75_UX280_CR0,26,280,280_.jpg" },
  { id:"nm0000226", nametext:"Will Smith",       avatar:M+"MV5BNTczMzk1MjU1MV5BMl5BanBnXkFtZTcwNDk2MzAyMg@@._V1_.jpg" },
  { id:"nm0000113", nametext:"Sandra Bullock",   avatar:M+"MV5BMTI5NDY5NjU3NF5BMl5BanBnXkFtZTcwMzQ0MTMyMw@@._V1_.jpg" },
  { id:"nm8855592", nametext:"Ella Bright",      avatar:M+"MV5BY2IwN2EwMmYtZTY1NS00ZjQ2LTgyODUtZjE3OGQ1MTQwYWQxXkEyXkFqcGc@._V1_CR395,129,1603,2405_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm10155944",nametext:"Belmont Cameli",   avatar:M+"MV5BNDVmOWE3ZTYtZDZiZC00MTQ4LWFkYWUtMjgwMDhjODZkMjkzXkEyXkFqcGc@._V1_CR406,183,2099,3149_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm3100933", nametext:"Mika Abdalla",     avatar:M+"MV5BMDIyNGU0Y2EtZTYwYy00NmYxLTlhMmEtOGJlNDE0MDlkYWRjXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm9822646", nametext:"Stephen Kalyn",    avatar:M+"MV5BZmIzNzZkNjgtMTIwYS00MmQxLWI0MTItMmQ4YzQ2ZTUzNWRjXkEyXkFqcGc@._V1_QL75_UX280_CR0,0,280,280_.jpg" },
  { id:"nm0186505", nametext:"Bryan Cranston",   avatar:M+"MV5BMTA2NjEyMTY4MTVeQTJeQWpwZ15BbWU3MDQ5NDAzNDc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0498956", nametext:"Rachelle Lefevre", avatar:M+"MV5BMTI5ODA2NDkxM15BMl5BanBnXkFtZTcwMjI0MjI0NA@@._V1_.jpg" },
  { id:"nm1940449", nametext:"Andrew Garfield", avatar:M+"MV5BYWQyNzhiZjYtNjJlOS00MTRlLWI0YTYtZjg1YzJmNTc2YjQwXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm1954240", nametext:"Teresa Palmer", avatar:M+"MV5BMDdhY2M0ZWUtNjYyZS00OGM5LTlkMGItZjhhYTZjNzEwOWFlXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0915989", nametext:"Hugo Weaving", avatar:M+"MV5BMjAxMzAyNDQyMF5BMl5BanBnXkFtZTcwOTM4ODcxMw@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0956526", nametext:"Madeline Zima", avatar:M+"MV5BZjVlOWFmMTMtMTdjYy00MWM4LTk2MTAtOGZlM2ZlZWM5YWNmXkEyXkFqcGc@._V1_QL75_UY280_CR70,0,280,280_" },
  { id:"nm0004874", nametext:"Vin Diesel", avatar:M+"MV5BMjExNzA4MDYxN15BMl5BanBnXkFtZTcwOTI1MDAxOQ@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0908094", nametext:"Paul Walker", avatar:M+"MV5BMjIwODc0OTk2Nl5BMl5BanBnXkFtZTcwOTQ5MDA0Mg@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0425005", nametext:"Dwayne Johnson", avatar:M+"MV5BOWUzNzIzMzQtNzMxYi00OWRiLTlhZjEtZTRjYWVkYzI4ZjMwXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0005458", nametext:"Jason Statham", avatar:M+"MV5BOWQ3MzY4ZjYtOGZmZC00OTI5LTk5OTktZmE1Y2VmZGVkY2YxXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0735442", nametext:"Michelle Rodriguez", avatar:M+"MV5BMTkwODIzMzYyMl5BMl5BanBnXkFtZTYwNzAyNjAz._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0108287", nametext:"Jordana Brewster", avatar:M+"MV5BMDgwMTkyMzUtZTY3OS00OTcwLWI1ZDEtMWFmNDNjYjQzOWJhXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0879085", nametext:"Tyrese Gibson", avatar:M+"MV5BMjA3MjU1NzY4OF5BMl5BanBnXkFtZTgwMzU3MDQxNTE@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0524839", nametext:"Ludacris", avatar:M+"MV5BMDE4NWZlN2UtZWRjZi00MGIwLWE2YmQtMTg5ODkzNjZhYzU2XkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0085407", nametext:"Lucas Black", avatar:M+"MV5BNTAzNjEyMTkxN15BMl5BanBnXkFtZTcwMzc3NTc4Nw@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0000621", nametext:"Kurt Russell", avatar:M+"MV5BMTk3MjkxNzQwMV5BMl5BanBnXkFtZTYwNDk4ODM1._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm2812026", nametext:"Nathalie Emmanuel", avatar:M+"MV5BZDA2ZmE1YTUtYTczZi00MDIxLWE3YTQtZWYzNGI3YzIzM2Q1XkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0665235", nametext:"Elsa Pataky", avatar:M+"MV5BMTAyNjU4MzkyNzleQTJeQWpwZ15BbWU3MDk2NTQ0Mjk@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm2933757", nametext:"Gal Gadot", avatar:M+"MV5BY2M1MjFhZTItM2RlOS00NDU4LWE2MTEtNzE3MjZlNWRhN2Y1XkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0437646", nametext:"Sung Kang", avatar:M+"MV5BMTEyMzMyMjQyMjFeQTJeQWpwZ15BbWU3MDkyMjU1NTk@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm3313925", nametext:"Ronda Rousey", avatar:M+"MV5BMjMzOTYwODY4NF5BMl5BanBnXkFtZTgwNzI2ODY4NTE@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm5404318", nametext:"Iggy Azalea", avatar:M+"MV5BMTQwNTg5MTIyMl5BMl5BanBnXkFtZTcwMDM4NjE2OQ@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0479471", nametext:"Shia LaBeouf", avatar:M+"MV5BZGY4MzQ0YjktNGVlNS00YzEyLTk1NzYtMzVjNzVlOWNmZWVjXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm1083271", nametext:"Megan Fox", avatar:M+"MV5BMTc5MjgyMzk4NF5BMl5BanBnXkFtZTcwODk2OTM4Mg@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0241049", nametext:"Josh Duhamel", avatar:M+"MV5BMjE3MDUyNjM1N15BMl5BanBnXkFtZTcwMDc3NDY2Mg@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0048932", nametext:"Simon Baker", avatar:M+"MV5BM2UyZDVmNWEtYTQ2NS00NDliLTljOWQtMjc0NzJiMjhmNTFkXkEyXkFqcGc@._V1_QL75_UY280_CR109,0,280,280_.jpg" },
  { id:"nm0000677", nametext:"Robin Tunney", avatar:M+"MV5BYjNmNzNiMDQtNDdmNi00ZDBjLWJmZGEtYzIwZGU0ZDM5ZmY1XkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm1085727", nametext:"Tim Kang", avatar:M+"MV5BMTQ3MzEwODc1MV5BMl5BanBnXkFtZTcwMzQxNDk3Mw@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm1466859", nametext:"Owain Yeoman", avatar:M+"MV5BNjMzN2RmYTItNjM4My00YmNjLTk1MWEtMTY3YjExZTU5YmEzXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm1119462", nametext:"Amanda Righetti", avatar:M+"MV5BNzE4NDllMGEtNzAyNy00YzljLWFjMTUtYmYxYzliMzVmYjI2XkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm2172512", nametext:"John Troy Donovan", avatar:M+"MV5BNTlmYjkyNjUtNzNiZC00MGNmLTk1ZjktOGNkZTQ5YzQ5MDVlXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0241870", nametext:"Rockmond Dunbar", avatar:M+"MV5BNGE2ZTI2MzItYzQzYy00YWQxLWIxZDEtMGVkZDFkNTE3NmMwXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0309461", nametext:"Michael Gaston", avatar:M+"MV5BMDhlNjZiODEtMDFjNS00YzFkLWJiYjMtMjY0ZjhiYTJjYTY4XkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0254712", nametext:"Aunjanue Ellis-Taylor", avatar:M+"MV5BMTg2Mzk4NjQ3NF5BMl5BanBnXkFtZTYwMjE5MjIz._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0935721", nametext:"Eric Winter", avatar:M+"MV5BMTQ1NjkwODYzMl5BMl5BanBnXkFtZTgwNTczNzYxMzE@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0005476", nametext:"Hilary Swank", avatar:M+"MV5BMDA0M2RlODktZmI4Yi00MWM2LTlkZmUtYTE1YWIzZTczZTNjXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm1013003", nametext:"Michael Ealy", avatar:M+"MV5BZGRkNDRlYTgtNWQ2Mi00MzhlLTg2OTItOTU1MDFlOGNkMzU2XkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm1591496", nametext:"Mike Colter", avatar:M+"MV5BMTEzNjhhMTYtOTIzMi00OWJiLTlmZDktYzdmMzhjYzQzMmZjXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm3354831", nametext:"Damaris Lewis", avatar:M+"MV5BZDNhNzQ3OTAtMGYyNC00Y2YyLThiOWItZWJmNTg4ZTAwOGIzXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  

  { id:"nm2200755", nametext:"Vica Kerekes", avatar:M+"MV5BY2IxNDcyMmQtODg0MS00ZGM5LWE2YTktMDRiMzhlYzlmMjI4XkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0532713", nametext:"Jiří Macháček", avatar:M+"MV5BMjA0MDM4NjA5Nl5BMl5BanBnXkFtZTcwODQ3NDQ4Mw@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm2539875", nametext:"Petra Hrebícková", avatar:M+"MV5BOGQzM2U5MTItMTMxYS00YzAzLWEyYWQtYTRjYWVjMWUzNjk5XkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0689990", nametext:"Bolek Polívka", avatar:M+"MV5BZmY2MDJiYTItNDFiNy00MTc3LWJlMTEtNzlkZWQxZTFlNWUzXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm5896355", nametext:"Anya Taylor-Joy", avatar:M+"MV5BMGZjYzcxNDEtNTU1Yi00Nzc3LTlhZjQtZTUwZDQxNjQ5MDIzXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm1165110", nametext:"Chris Hemsworth", avatar:M+"MV5BOTU2MTI0NTIyNV5BMl5BanBnXkFtZTcwMTA4Nzc3OA@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm9471695", nametext:"Charlee Fraser", avatar:M+"MV5BMTA3ZDk4NTgtNjk3My00ZDJlLTlkMjItNDI2ZjMxMGQ1YjJkXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },


  { id:"nm0142972", nametext:"Amira Casar", avatar:M+"MV5BMTgzOTAyMDg4OF5BMl5BanBnXkFtZTgwNTA5OTExMDI@._V1_QL75_UY280_CR70,0,280,280_.jpg" },
  { id:"nm0797382", nametext:"Rocco Siffredi", avatar:M+"MV5BMTY4NjUzNzQ0OF5BMl5BanBnXkFtZTcwOTIyNTcxOA@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm1832584", nametext:"Mario Casas", avatar:M+"MV5BM2E2YTExNTgtY2JhMC00YTMxLWFmMmMtMjEwODM0MmI2Yzg2XkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0951958", nametext:"Luis Zahera", avatar:M+"MV5BOWFiMjg4YTUtMWVhNS00NGE1LTk4MGMtZDJiODk2ZDc3MzEwXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm6375242", nametext:"Mariela Garriga", avatar:M+"MV5BYmIyYjgzY2ItMGE2OC00NjVjLTg3MmMtY2IwZjM5N2MwNDRmXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm1155977", nametext:"Nora Navas", avatar:M+"MV5BMTQzNzk5MTYxMF5BMl5BanBnXkFtZTcwNzE4Nzg0NA@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm1079062", nametext:"Oriol Paulo", avatar:M+"MV5BOTYxY2ZjOGEtZDNhOS00MWM0LWJjMzItZjZlYzY1YjEwNmI3XkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0880811", nametext:"Cristina Umaña", avatar:M+"MV5BZjVhZjBhZTctMmNhMC00OTgwLWJhNjUtMDU5ZGU3ZGRlMzRkXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },

  { id:"nm1086543", nametext:"Amanda Seyfried", avatar:M+"MV5BYTM0ZDcxNzctMzIwNi00NjliLTg5YzEtZDc4MDk0MDFiNzA4XkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm3996999", nametext:"Brandon Sklenar", avatar:M+"MV5BYTNkZDRlYWMtNWQ2MC00ODY2LWI5YmItMGIwOTJkYzAzMTNiXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },


  { id:"nm9217750", nametext:"Shaïn Boumedine", avatar:M+"MV5BNThmNjAxNDUtNmVjYi00ZmQyLWI4MGYtNmNlNjg3NjM0ODUzXkEyXkFqcGc@._V1_QL75_UY280_CR70,0,280,280_jpg" },
  { id:"nm9056043", nametext:"Ophélie Bau", avatar:M+"MV5BNTM1OTA4OTE1N15BMl5BanBnXkFtZTgwNjg4NjIwODM@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0444248", nametext:"Salim Kechiouche", avatar:M+"MV5BODgyM2NkN2MtYzY4Yi00NWUzLWJhZjItMzk2NWZkNjZhYWI2XkEyXkFqcGc@._V1_QL75_UY280_CR70,0,280,280_jpg" },
  { id:"nm7823472", nametext:"Alexia Chardard", avatar:"https://media.themoviedb.org/t/p/w600_and_h900_face/eNoG98A3T4WtjGg43RxBSGVphVi.jpg" },
  { id:"nm8437834", nametext:"Lou Luttiau", avatar:"https://media.themoviedb.org/t/p/w600_and_h900_face/bNgpkh6NabQ0KuuS3jGvbCQsQpm.jpg" },
  { id:"nm2082567", nametext:"Hafsia Herzi", avatar:M+"MV5BMTU4OTAzMjQ2N15BMl5BanBnXkFtZTcwMjEyMTY1Mg@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },

  { id:"nm1812637", nametext:"Virginie Efira", avatar:M+"MV5BODM0ODZkMTMtMDE1MC00YzI2LTg2YzAtMTVlMjZhNTYwMmFlXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0001648", nametext:"Charlotte Rampling", avatar:M+"MV5BMTU0MTgyMjIzMF5BMl5BanBnXkFtZTcwOTc3NTA0Nw@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm7346682", nametext:"Daphné Patakia", avatar:M+"MV5BNTg0NmQ3ZjctNzg1My00MmJhLTk0N2UtNjkzZjQ3Yjk2NDkzXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm0933727", nametext:"Lambert Wilson", avatar:M+"MV5BMTU3NDQ5MjYzOF5BMl5BanBnXkFtZTcwMzU5OTEzMw@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
  { id:"nm8317321", nametext:"Louise Chevillotte", avatar:M+"MV5BY2I2NDQ3OWItODRhNC00ODM5LThkM2YtYWE4NDQ3OGY4OWFiXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },

{ id:"nm7327253", nametext:"Loubna Abidar", avatar:M+"MV5BNDkwMWY2MjItZjM0ZC00ZGM2LTkzZGYtNzc5Mjc1ODg0NGU1XkEyXkFqcGc@._V1_QL75_UY280_CR119,0,280,280_.jpg" },
{ id:"nm7327254", nametext:"Asmaa Lazrak", avatar:M+"MV5BMjQxMDc4NDc2MF5BMl5BanBnXkFtZTgwMTcyNjU3NjE@._V1_QL75_UY280_CR119,0,280,280_.jpg" },
{ id:"nm7327255", nametext:"Halima Karaouane", avatar:M+"MV5BMTkyMDg0NjE5MF5BMl5BanBnXkFtZTgwMDcyNjU3NjE@._V1_QL75_UY280_CR119,0,280,280_.jpg" },

{ id:"nm8376906", nametext:"Maddy Hillis", avatar:M+"MV5BZmE3YzMwYTYtMGU4Zi00ZmY3LWI0NjQtYjUwN2MwYWUxNTdhXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm4470278", nametext:"Karis Cameron", avatar:M+"MV5BM2QxMDBjZjMtMzNiZS00ODAwLWE3ZWItYTNkOTc3ZjdkNDRmXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm2244205", nametext:"Léa Seydoux", avatar:M+"MV5BMjM3MTczNzY1MF5BMl5BanBnXkFtZTgwNjgwODgzNDE@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm2650819", nametext:"Adèle Exarchopoulos", avatar:M+"MV5BMTg2NTQ1NDkwNF5BMl5BanBnXkFtZTgwOTA3NDYyMDE@._V1_QL75_UY280_CR70,0,280,280_.jpg" },
{ id:"nm0000243", nametext:"Denzel Washington", avatar:M+"MV5BMjExMjY5ODYyM15BMl5BanBnXkFtZTgwOTU0OTg0NDM@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0000204", nametext:"Natalie Portman", avatar:M+"MV5BNjk1M2RmODAtMjE0Ny00N2U0LWIwNWYtZTAxMDFiMzk1MjU5XkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0000136", nametext:"Johnny Depp", avatar:M+"MV5BZjA3NzZiZDktZjc2My00MzY2LThhOWMtZGFjYzg4ZDI2ZWVmXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0424060", nametext:"Scarlett Johansson", avatar:M+"MV5BMTM3OTUwMDYwNl5BMl5BanBnXkFtZTcwNTUyNzc3Nw@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0000210", nametext:"Julia Roberts", avatar:M+"MV5BMTQzNjU3MDczN15BMl5BanBnXkFtZTYwNzY2Njc4._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0005109", nametext:"Mila Kunis", avatar:M+"MV5BODQyNTQyNzY4MV5BMl5BanBnXkFtZTcwODg5MDA3MQ@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0068338", nametext:"Kristen Bell", avatar:M+"MV5BMjA1Njc0MTUzN15BMl5BanBnXkFtZTgwNTg1MjEwNDI@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm1297015", nametext:"Emma Stone", avatar:M+"MV5BMjI4NjM1NDkyN15BMl5BanBnXkFtZTgwODgyNTY1MjE@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0000129", nametext:"Tom Cruise", avatar:M+"MV5BMmU1YWU1NmMtMjAyMi00MjFiLWFmZmUtOTc1ZjI5ODkxYmQyXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm2858875", nametext:"Sydney Sweeney", avatar:M+"MV5BZTIwYmNjMjctYTAyZi00Njg0LWJmZWQtZTc1MmZjZjBiMmQ4XkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm1157358", nametext:"Michelle Monaghan", avatar:M+"MV5BMzUzMTNkY2QtOTBkZi00YjFlLThmMTgtM2NjNTQ1NzZiNTQ5XkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0000093", nametext:"Brad Pitt", avatar:M+"MV5BMjA1MjE2MTQ2MV5BMl5BanBnXkFtZTcwMjE5MDY0Nw@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm1869101", nametext:"Ana de Armas", avatar:M+"MV5BZDAxOWQ0NmMtNTIzNS00YTdkLWI4MzAtZDM3ZDdmYTNlMjZmXkEyXkFqcGc@._V1_QL75_UY280_CR70,0,280,280_.jpg" },
{ id:"nm5611121", nametext:"Millie Bobby Brown", avatar:M+"MV5BNzI5MWI0NGMtMmMyMC00MWUzLWE4ZjktNTA3MTMyZDMxNDExXkEyXkFqcGc@._V1_QL75_UY280_CR70,0,280,280_.jpg" },
{ id:"nm0005123", nametext:"Ali Larter", avatar:M+"MV5BMjE0MzA4Njc1NF5BMl5BanBnXkFtZTcwOTczNTUxNw@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm3627601", nametext:"Meghann Fahy", avatar:M+"MV5BOWEwZThmZGEtNDBlYy00NWY4LTg5YzItM2Y0ZTcwOWYxODViXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0000206", nametext:"Keanu Reeves", avatar:M+"MV5BNDEzOTdhNDUtY2EyMy00YTNmLWE5MjItZmRjMmQzYTRlMGRkXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0000173", nametext:"Nicole Kidman", avatar:M+"MV5BMTk1MjM5NDg4MF5BMl5BanBnXkFtZTcwNDg1OTQ4Nw@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0004266", nametext:"Anne Hathaway", avatar:M+"MV5BYWQ5MzViNjUtODdmMi00MjYxLTg0OTItM2NkOTg1YzFjYjMxXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm2225369", nametext:"Jennifer Lawrence", avatar:M+"MV5BOTU3NDE5MDQ4MV5BMl5BanBnXkFtZTgwMzE5ODQ3MDI@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0001473", nametext:"Laura Linney", avatar:M+"MV5BMTMyMDc3Mzc2M15BMl5BanBnXkFtZTcwMjc5OTcyMg@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0001401", nametext:"Angelina Jolie", avatar:M+"MV5BODg3MzYwMjE4N15BMl5BanBnXkFtZTcwMjU5NzAzNw@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0000234", nametext:"Charlize Theron", avatar:M+"MV5BMTk5Mzc4ODU0Ml5BMl5BanBnXkFtZTcwNjU1NTI0Mw@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0004851", nametext:"Penélope Cruz", avatar:M+"MV5BMTM0Mzc1MTc2OF5BMl5BanBnXkFtZTcwMzE4MzQxMw@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0683253", nametext:"Rosamund Pike", avatar:M+"MV5BNDQ5MDIyMjg3NV5BMl5BanBnXkFtZTgwOTU2NTE0NDM@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm3053338", nametext:"Margot Robbie", avatar:M+"MV5BMTgxNDcwMzU2Nl5BMl5BanBnXkFtZTcwNDc4NzkzOQ@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0000658", nametext:"Meryl Streep", avatar:M+"MV5BMTU4Mjk5MDExOF5BMl5BanBnXkFtZTcwOTU1MTMyMw@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0000194", nametext:"Julianne Moore", avatar:M+"MV5BMTM5NDI1MjE2Ml5BMl5BanBnXkFtZTgwNDE0Nzk0MDE@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0000701", nametext:"Kate Winslet", avatar:M+"MV5BODgzMzM2NTE0Ml5BMl5BanBnXkFtZTcwMTcyMTkyOQ@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0000702", nametext:"Reese Witherspoon", avatar:M+"MV5BZDY0MzM5MTktYzEzNC00MWI0LTgyZTUtZDY2NGFjNDg3OGRjXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0000161", nametext:"Salma Hayek", avatar:M+"MV5BMzkyMTk2NzM2Ml5BMl5BanBnXkFtZTcwNDQ4MjYzMg@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0007155", nametext:"Lynda Boyd", avatar:M+"MV5BMjE2NTA1NTMwMl5BMl5BanBnXkFtZTcwMTY5ODQzMQ@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm1896459", nametext:"Victoria Duffield", avatar:M+"MV5BZWMxMjJiOGItOWU4NC00YmFmLWJiOWUtN2JmN2U1ODhiNjMwXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0005351", nametext:"Ryan Reynolds", avatar:M+"MV5BMzRiNDhiMDQtYWZkMS00ZjU5LTg5NzUtOTc4NzE2Yzc0ZWUwXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0005460", nametext:"Mary Steenburgen", avatar:M+"MV5BMTk1OTI5OTc0Nl5BMl5BanBnXkFtZTcwNjc5NDMwNA@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0015196", nametext:"Malin Akerman", avatar:M+"MV5BMjA4ODAwMjIwOV5BMl5BanBnXkFtZTcwMzI2NDA2OA@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0647698", nametext:"Kaitlin Olson", avatar:M+"MV5BMTMxODAwMjQxNV5BMl5BanBnXkFtZTYwODEyMjAz._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0839326", nametext:"Daniel Sunjata", avatar:M+"MV5BN2ZmYTA2MWYtNThmNS00YmIwLTliN2YtZmE3NDVmNzE0YzA0XkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm4124560", nametext:"Javicia Leslie", avatar:M+"MV5BMTY1M2I3NzItYTFkZS00NDhmLTllN2QtYjVkOGZhYmZjZWZmXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm2727714", nametext:"Deniz Akdeniz", avatar:M+"MV5BNjZlZDJlODktYzYxYy00ZDE4LTg2ZmQtNTIzMDc0Mjc0NWJhXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm8165151", nametext:"Amirah J", avatar:M+"MV5BMzVjOWJiZjMtNWZjMC00OWU2LWJlOGMtOTZhYWIwZjY2NDJkXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm13185378", nametext:"Matthew Lamb", avatar:M+"MV5BOGJkZGI5ZDMtOWExMy00MjE0LWEzOGQtNDJhYmY2NjAzMmIyXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm0721332", nametext:"Judy Reyes", avatar:M+"MV5BMTY0NTgzOTMzM15BMl5BanBnXkFtZTcwODUwMTY4MQ@@._V1_QL75_UX280_CR0,24,280,280_.jpg" },

{ id:"nm3089715", nametext:"Sarah Hunter", avatar:M+"MV5BODkzYTM4OTItOGE3Ni00N2I4LTkwZjYtZTk0Njg4MGViZDc3XkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm7205759", nametext:"Pristine Edge", avatar:M+"MV5BZjA5OWQ0ZjItZjBiOC00ZTEwLWEwMTEtMmM3NTVkMTNjYzcwXkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },
{ id:"nm7078596", nametext:"Aria Alexander", avatar:M+"MV5BMjk3MTIwNjUtMjFhNi00NzgyLWFiNDItOGZjM2FiYmM2ODM4XkEyXkFqcGc@._V1_QL75_UX280_CR0,24,280,280_.jpg" },

].filter(p => p.nametext);   // نتجاهل الإدخالات الفارغة (أضف أسماءها لتظهر)

const castById = new Map(CAST.map(p => [p.id, p]));
const castIds = item => (item.cast || []).map(e => typeof e === 'string' ? e : e.id).filter(id => castById.has(id));

function initialsOf(name){
  const p = String(name).trim().split(/\s+/).filter(Boolean);
  return p.length ? (p[0][0] + (p.length > 1 ? p[p.length-1][0] : '')).toUpperCase() : '?';
}

// إذا فشلت الصورة تظهر الأحرف الأولى فوق خلفية متدرجة
function castFallback(img){
  img.onerror = null;
  const box = img.parentElement;
  box.style.background = fallbackGradient(box.dataset.seed);
  box.innerHTML = `<span class="cast-initials">${box.dataset.initials}</span>`;
}

function avatarHtml(person){
  const seed = person.id;
  const ini = esc(initialsOf(person.nametext));
  const inner = person.avatar
    ? `<img src="${esc(person.avatar)}" alt="" loading="lazy" onerror="castFallback(this)">`
    : `<span class="cast-initials">${ini}</span>`;
  const bg = person.avatar ? '' : `style="background:${fallbackGradient(seed)}"`;
  return `<div class="cast-avatar" data-seed="${seed}" data-initials="${ini}" ${bg}>${inner}</div>`;
}

function castPerson(entry){
  const ref = typeof entry === 'string' ? { id: entry } : entry;
  const p = castById.get(ref.id);
  if(!p) return '';
  return `<div class="cast-person" data-cast="${esc(p.id)}" title="كل أعمال ${esc(p.nametext)}">
    ${avatarHtml(p)}
    <div class="cast-name">${esc(p.nametext)}</div>
    ${ref.role ? `<div class="cast-role">${esc(ref.role)}</div>` : ''}
  </div>`;
}

function renderCast(item){
  const el = document.getElementById('castSection');
  const list = (item.cast || []).map(castPerson).filter(Boolean);
  if(!list.length){ el.style.display = 'none'; el.innerHTML = ''; return; }
  el.style.display = 'block';
  el.innerHTML = `
    <div class="cast-head"><div class="section-title">طاقم التمثيل</div><div class="section-count">${list.length}</div></div>
    <div class="cast-row">${list.join('')}</div>`;
}
