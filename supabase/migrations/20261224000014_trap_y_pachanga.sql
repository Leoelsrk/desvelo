-- Desvelo · suma trap y pachanga a los géneros de música.
alter table public.perfiles drop constraint perfiles_musica_check, add constraint perfiles_musica_check
  check (musica <@ array['Trap','Reggaetón','Electrónica','Pachanga','Corridos','Urbano chileno','Reggaetón antiguo','Techno','House','Cumbia','Salsa y bachata','Pop','Rock']);
