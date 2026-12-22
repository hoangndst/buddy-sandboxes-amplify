-- allow full-size source images to reach server-side cropping and optimization

alter table public.profile_image_uploads
  drop constraint profile_image_uploads_byte_size_check;

alter table public.profile_image_uploads
  add constraint profile_image_uploads_byte_size_check
  check (byte_size between 1 and 5242880);
