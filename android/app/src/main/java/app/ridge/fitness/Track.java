package app.ridge.fitness;

/** Monotonic session clock plus a conservative GPS filter. Units are milliseconds and metres. */
final class Track {
    static final float MAX_ACCURACY=20;
    private long accumulated, start=-1, lastFix=-1;
    private double lat,lon;
    private float accuracy;
    private double distance;
    private int laps;

    Track(long elapsed, double distance, int laps) {
        accumulated=Math.max(0,elapsed);
        this.distance=Math.max(0,distance);
        this.laps=Math.max(0,laps);
    }
    boolean active() { return start>=0; }
    long elapsed(long now) { return accumulated + (active()?Math.max(0,now-start):0L); }
    int meters() { return (int)Math.round(distance); }
    int laps() { return laps; }
    void lap() { if (active()) laps++; }
    void begin(long now) { if (!active()) { start=now; lastFix=-1; } }
    void pause(long now) { accumulated=elapsed(now); start=lastFix=-1; }

    boolean accept(long now, long at, double latitude, double longitude, float radius, float speed) {
        if (!active() || radius<=0 || !Float.isFinite(radius) || radius>MAX_ACCURACY || at<=lastFix ||
            now-at>8000 || at-now>1000 || !Double.isFinite(latitude) || !Double.isFinite(longitude) ||
            Math.abs(latitude)>90 || Math.abs(longitude)>180) return false;
        if (lastFix>=0) {
            double d = distance(lat,lon,latitude,longitude);
            double seconds = (at-lastFix)/1000.0;
            if (seconds<45) {
                // Suppress position drift while standing, impossible jumps and sub-accuracy jitter.
                if ((speed>=0 && speed<0.4f) || d < Math.max(2.5, (accuracy+radius)*0.25) || d > seconds*14+3) return false;
                distance+=d;
            }
        }
        lat=latitude;
        lon=longitude;
        lastFix=at;
        accuracy=radius;
        return true;
    }
    private static double distance(double lat1,double lon1,double lat2,double lon2) {
        double dy=Math.sin(Math.toRadians(lat2-lat1)/2);
        double dx=Math.sin(Math.toRadians(lon2-lon1)/2);
        double a=dy*dy+Math.cos(Math.toRadians(lat1))*Math.cos(Math.toRadians(lat2))*dx*dx;
        return 12742000.0*Math.asin(Math.sqrt(Math.min(1.0,a)));
    }
}
