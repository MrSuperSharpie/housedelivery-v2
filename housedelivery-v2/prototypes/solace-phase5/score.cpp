// Solace / Still Light. Original stereo score in D major, no recorded samples.
// clang++ -O3 -std=c++17 score.cpp -o /tmp/solace-score
// /tmp/solace-score | ffmpeg -f f32le -ar 48000 -ac 2 -i - -c:a aac -b:a 224k -movflags +faststart ../../artifacts/solace-cinematic-edition/master/solace.m4a
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <random>
#include <vector>
using namespace std;
constexpr double liftOffset=8.69; // First roof movement at 24.29 instead of 15.60.
constexpr int rate=48000, N=int(rate*(81.582353+liftOffset));
struct Frame { float l=0,r=0; };
vector<Frame> out(N);
mt19937 seed(7719);
double rnd(){return double(seed())/seed.max()*2-1;}
double hz(int n){return 440*exp2((n-69)/12.);}
double ramp(double t){t=clamp(t,0.,1.);return t*t*(3-2*t);}
void mix(int i,double x,double pan){
  if(i<0||i>=N)return;
  out[i].l+=x*(1-pan);out[i].r+=x*(1+pan);
}
// Soft double- and triple-strung piano. Individual string tuning, strike
// position, bridge coloration, felt and damper release vary with register.
void key(double at,int n,double vel,double hold=3.4,bool muted=false){
  const double f=hz(n), pan=clamp((n-59)*.014,-.3,.34);
  int len=min(int(rate*(hold+1.2)),N-int(at*rate));
  if(len<=0)return;
  vector<float> signal(len);
  int strings=n<44?1:n<55?2:3;
  double strike=.125+.012*rnd(), stiff=.000105+.00012*pow(f/750.,2);
  for(int s=0;s<strings;s++){
    double detune=1+(s-(strings-1)*.5)*(.00096+.00032*rnd());
    for(int h=1;h<=min(24,int(8500/f));h++){
      double freq=f*h*sqrt(1+stiff*h*h)*detune;
      double energy=sin(h*strike*M_PI)*pow(h,-1.22)*exp(-freq/(1150+vel*1800));
      energy*=1+.27*cos(freq*.016)+.10*rnd();
      double loss=exp(-(.47+freq*.00069+h*.14+(muted?4.5:0))/rate);
      double phase=.1*rnd(), a=2*loss*cos(2*M_PI*freq/rate), b=loss*loss;
      double x=energy*sin(phase),y=energy*sin(phase-2*M_PI*freq/rate)/loss;
      for(int i=0;i<len;i++){
        signal[i]+=x;
        double v=x*a-y*b;y=x;x=v;
      }
    }
  }
  double felt=0,tail=0, noise=0;
  for(int i=0;i<len;i++){
    double t=double(i)/rate;
    noise+=.15*(rnd()-noise);
    felt+=.23*(noise-felt);
    tail+=.055*(felt-tail);
    double s=signal[i]/strings+(felt-tail)*.082*exp(-t*48);
    mix(int(at*rate)+i, s*vel*ramp(t/.008)*exp(-max(t-hold,0.)*6),pan);
  }
}
// Layered bowed section. A table of bridge modes is played by independent
// desks with continuously varying bow pressure, pitch drift and vibrato.
constexpr int sizeTable=16384;
void bow(double at,int n,double length,double gain,double pan,double attack=1.28){
  const double f=hz(n);
  array<double,sizeTable> table{};
  for(int h=1;h<=min(22,int(6200/f));h++){
    double level=pow(h,-1.28)*exp(-h*f/2700.)*(1+.35*cos(f*h*.012));
    double phase=rnd()*1.7;
    for(int i=0;i<sizeTable;i++)table[i]+=level*sin(2*M_PI*h*i/sizeTable+phase);
  }
  for(int d=0;d<7;d++){
    double pos=(1+rnd())*.5, drift=rnd()*3.14, vib=4.45+.62*rnd();
    double stretch=f/rate*(1+rnd()*.0034);
    double spread=pan+.37*rnd(), speed=.33+.16*rnd();
    double start=at+.11*rnd(), amp=gain*(1+.1*rnd())/sqrt(7.);
    double wind=0;
    for(int i=0;i<int(length*rate);i++){
      double t=double(i)/rate;
      double air=sin(6.283*speed*t+drift);
      pos+=stretch*(1+.00165*air+.0026*sin(6.283*vib*t+air+drift));
      if(pos>=1)pos-=1;
      double u=pos*sizeTable;
      int index=int(u);
      double color=table[index]+(table[(index+1)%sizeTable]-table[index])*(u-index);
      wind+=.095*(rnd()-wind);
      double env=ramp(t/attack)*ramp((length-t)/1.54)*(.86+.14*air);
      mix(int(start*rate)+i, (color+.029*wind)*amp*env,spread);
    }
  }
}
void resonance(double at,int n,double gain){
  double f=hz(n);
  for(auto ratio:{1.,2.003,3.985,5.135}){
    double a=2*cos(2*M_PI*ratio*f/rate), y=0,x=sin(2*M_PI*ratio*f/rate);
    double decay=exp(-(1.04+ratio*.4)/rate), amp=gain/ratio;
    double side=.48*rnd();
    for(int i=0;i<rate*3;i++){
      mix(int(at*rate)+i,x*amp*ramp(i/1290.),side);
      double v=a*x-y;y=x;x=v;amp*=decay;
    }
  }
}
struct Bar {double t; int low,a,b,c,d; double intensity;};
const Bar bars[]={
  {0,35,47,54,61,66,.45},{2.48,31,50,57,59,66,.57},
  {7.1,38,50,54,61,64,.73},{10.9,35,47,54,57,62,.62},
  {13.8,31,50,55,59,66,.67},{16.7,33,52,57,59,62,.73},
  {15.72,38,50,57,64,66,.85},{20.42,33,49,52,59,64,.69},
  {25.13,35,50,54,57,62,.74},{29.84,31,50,55,59,66,.72},
  {33.36,33,52,57,59,64,.86},{36.78,31,50,54,59,62,.55},
  {40.78,35,47,54,62,64,.62},{45.18,31,50,57,59,66,.72},
  {49.12,38,50,54,57,64,.78},{53.06,33,49,52,59,64,.71},
  {56.45,31,50,55,59,66,.81},{60.41,35,47,54,62,66,.85},
  {62.76,33,49,52,59,64,.93},{65.12,31,50,55,59,66,1.02},
  {68.48,33,52,57,62,64,1.03},{70.38,33,52,57,61,64,.83},
  {72.51,38,50,57,64,66,.9},{77.7,38,50,54,57,62,.36}
};
void arrange(){
  for(int k=0;k<24;k++){
    const auto [cue,root,a,b,c,d,v]=bars[k];
    // The downbeat at the roof lift moves with the picture. Keep every
    // subsequent interval intact, including the return to the logo.
    const double t=cue+(k>=6?liftOffset:0);
    double span=(k<23?bars[k+1].t:80.7)-cue+(k==5?liftOffset:0);
    double enter=k==0?0:t-.79;
    bow(enter,root,span+1.72,v*.105,0);
    bow(enter+.14,a,span+1.8,v*.074,-.23);
    bow(enter+.32,b,span+1.86,v*.061,.28);
    if(k>0){
      bow(enter+.54,c,span+1.49,v*.049,-.35);
      bow(enter+.72,d,span+1.57,v*.049,.24);
    }
    if(k>=16&&k<=22)bow(enter+.66,b+12,span+1.62,v*(k>=18?.051:.029),-.11);
    if(k==0||k==23||k==21)continue;
    key(t,root,.34*v,span);
    key(t+.058,b,.32*v,span-.15);
    key(t+.106,d,.275*v,span-.21);
    // Alternating figures under assembly. Three contrapuntal strands
    // enter in sequence at the pathway split, then leave space at convergence.
    if((k>=3&&k<=10)||(k>=12&&k<=15)||(k>=17&&k<=19)){
      int count=k<5?4:span>3.25?8:4;
      int pattern[]={a,b,c,b,d,b,c,b};
      for(int j=0;j<count;j++){
        double moment=t+span*j/count+.007*rnd();
        key(moment,pattern[j],v*(j%2?.116:.203),.39,true);
        if(k>=13&&k<=15&&j%2==1)resonance(moment+.035,pattern[j]+12,.012);
        if(k>=14&&k<=15&&j%4==2)key(moment+.14,a-12,.21,.59);
      }
    }
  }
  // Top line and responses. Free timing around picture edits.
  const double solo[][3]={
    {3.22,69,.52},{4.68,71,.31},{6.04,74,.39},{7.24,76,.51},{9.1,73,.28},
    {11.04,74,.38},{12.49,69,.26},{13.94,71,.4},{15.39,66,.23},{16.85,64,.32},
    {15.89,69,.49},{17.51,76,.29},{18.08,78,.38},{19.32,76,.24},
    {20.7,73,.41},{22.84,71,.32},{23.42,69,.23},{25.35,66,.4},
    {27.62,62,.24},{29.99,66,.45},{31.25,69,.32},{32.54,71,.34},
    {33.49,76,.43},{35.1,73,.25},{36.97,74,.35},{38.52,71,.31},{39.8,69,.26},
    {41,66,.29},{43.12,62,.25},{45.42,59,.36},{47.16,62,.26},
    {49.24,66,.35},{51.18,69,.33},{53.26,71,.39},{54.86,73,.37},
    {56.53,74,.53},{57.77,69,.31},{58.48,71,.34},{60.58,66,.44},
    {62.95,64,.42},{64.65,69,.28},{65.39,71,.44},{66.15,74,.35},
    {67.37,78,.41},{68.77,76,.45},{70.48,73,.32},
    {72.58,74,.57},{73.87,69,.24},{75.64,66,.26},{77.96,62,.23}
  };
  for(size_t i=0;i<sizeof(solo)/sizeof(*solo);i++){
    const auto &[at,note,vel]=solo[i];
    key(at+(i>=10?liftOffset:0),int(note),vel,2.87);
  }
  key(19.66,71,.31,1.6);
  key(22.92,76,.39,2.4);
  for(double t:{.48,7.22,24.31,49.63,65.31,81.38,86.82})resonance(t,81,.023);
  resonance(.17,54,.034);
  resonance(2.37,86,.013);
  resonance(81.52,86,.02);
}
// Eight-channel orthogonal feedback delay network with diffusion,
// frequency-dependent losses, early reflections and a soft master stage.
void finish(){
  int lens[]={2141,2417,2647,3001,3253,3803,4057,4451};
  float tank[8][4500]={},low[8]={}, dc[2]={};
  vector<Frame> mixdown(N);
  double peak=0;
  for(int i=0;i<N;i++){
    float a[8],s=0;
    for(int j=0;j<8;j++){
      low[j]+=.45f*(tank[j][i%lens[j]]-low[j]);
      a[j]=low[j];s+=a[j];
    }
    Frame dry=out[i];
    for(int j=0;j<8;j++)
      tank[j][i%lens[j]]=(s*.25f-a[j])*.868f+((j&1)?dry.l:dry.r)*((j&2)?-.32f:.32f);
    Frame wet={a[0]-a[3]+a[4]-a[7], a[1]-a[2]+a[5]-a[6]};
    if(i>1739){wet.l+=out[i-1387].r*.38;wet.r+=out[i-1739].l*.38;}
    double gain=ramp(i/(.43*rate))*ramp((N-i)/(4.12*rate));
    auto channel=[&](float x,int j){
      dc[j]+=.003f*(x-dc[j]);
      double z=tanh((x-dc[j])*1.27)*gain;
      peak=max(peak,abs(z));
      return float(z);
    };
    mixdown[i]={channel(dry.l+.37f*wet.l,0),channel(dry.r+.37f*wet.r,1)};
  }
  for(auto &v:mixdown){v.l*=.76/peak;v.r*=.76/peak;}
  fwrite(mixdown.data(),sizeof(Frame),N,stdout);
}
int main(){arrange();finish();}
