in vec3 a_box;
uniform float u_width;
uniform vec3 u_grid;
out vec3 v_box;
void main(){
  v_box=vec3(a_box.xy*u_width,u_grid.x+a_box.z*u_grid.y*u_grid.z);
  gl_Position=czm_modelViewProjection*vec4(v_box,1.);
}
